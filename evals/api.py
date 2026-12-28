"""The few API calls a customer's browser makes."""

import json
import urllib.error
import urllib.request
from time import sleep


class Api:
    def __init__(self, url: str):
        self.url = url

    def hold_conversation(self, language: str, device: str, messages: tuple[str, ...]) -> dict:
        first, *others = messages
        view = self._post("/conversations", language=language, device=device, message=first)
        view = self._let_agent_work(view)
        for message in others:
            if view["phase"] not in ("idle", "awaiting_approval"):
                break
            view = self._post(f"/conversations/{view['id']}/messages", message=message)
            view = self._let_agent_work(view)
        return view

    def _let_agent_work(self, view: dict) -> dict:
        while view["needsAdvance"]:
            view = self._post(f"/conversations/{view['id']}/advance")
        return view

    def _post(self, path: str, **body) -> dict:
        request = urllib.request.Request(
            self.url + path, json.dumps(body).encode(), {"Content-Type": "application/json"}
        )
        for pause in (2, 10, None):
            try:
                with urllib.request.urlopen(request, timeout=600) as response:
                    return json.load(response)
            except urllib.error.HTTPError as error:
                # 503 means the model did not answer, and asking again is safe.
                if error.code != 503 or pause is None:
                    raise
                sleep(pause)
        raise AssertionError("unreachable")
