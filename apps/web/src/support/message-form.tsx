'use client';

import { ArrowRight, Pencil } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useDictionary } from '@/i18n/use-dictionary';
import buttons from '@/ui/button.module.css';
import styles from './message-form.module.css';

export function MessageForm(props: {
  initial?: string;
  submit: string;
  look?: 'primary' | 'secondary';
  onSubmit: (message: string) => void;
}) {
  const { support } = useDictionary();
  const [message, setMessage] = useState(props.initial ?? '');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    props.onSubmit(message);
    // A first message stays in case it can't be sent.
    if (!props.initial) setMessage('');
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.input}>
        <textarea
          rows={1}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={sendOnEnter}
          aria-label={support.yourMessage}
          placeholder={support.yourMessage}
          maxLength={500}
          required
          autoComplete="off"
        />
        <Pencil size={19} />
      </label>
      <button className={buttons[props.look ?? 'primary']}>
        {props.submit}
        <ArrowRight size={21} />
      </button>
    </form>
  );
}

function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}
