"""The few API calls a customer's browser makes."""

import json
import urllib.error
import urllib.request
from collections.abc import Callable
from time import sleep

# Asking again is safe then: the API saved nothing.
MODEL_DID_NOT_ANSWER = 503
RETRY_PAUSES = (2, 10)


class Api:
    def __init__(self, url: str, extra_headers: Callable[[], dict[str, str]] = dict):
        self.url = url
        self.extra_headers = extra_headers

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
            self.url + path,
            json.dumps(body).encode(),
            {"Content-Type": "application/json", **self.extra_headers()},
        )
        for pause in RETRY_PAUSES:
            try:
                return _send(request)
            except urllib.error.HTTPError as error:
                if error.code != MODEL_DID_NOT_ANSWER:
                    raise
            sleep(pause)
        return _send(request)


def _send(request: urllib.request.Request) -> dict:
    with urllib.request.urlopen(request, timeout=600) as response:
        return json.load(response)
