'use client';

import { CalendarCheck, Gauge, ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react';
import Image from 'next/image';
import type { DeviceSummary } from '@nordwarm/contracts';
import { useConversation } from '@/conversation/conversation-provider';
import { useDictionary } from '@/i18n/use-dictionary';
import { Card } from '@/ui/card';
import { HeatingIcon } from '@/ui/heating-icon';
import styles from './heating-card.module.css';

/** The heating every visitor starts with, shown until the API has sent its data. */
const sampleHeating: DeviceSummary = {
  errorCode: 'K21',
  pressureBar: 1.5,
  boughtIn: 2017,
  warrantyValid: false,
};

export function HeatingCard() {
  const { heating } = useDictionary();
  const { view } = useConversation();
  const device = view?.device ?? sampleHeating;

  return (
    <Card
      title={heating.title}
      icon={<HeatingIcon />}
      onPhones={view ? 'open' : 'folded'}
      className={styles.card}
    >
      <Image src="/heating.webp" alt="" width={400} height={600} className={styles.picture} />
      <dl className={styles.values}>
        <Value icon={TriangleAlert} label={heating.errorCode} isFault>
          {device.errorCode ?? '–'}
        </Value>
        <Value icon={Gauge} label={heating.pressure}>
          {heating.bar(device.pressureBar)}
        </Value>
        <Value icon={CalendarCheck} label={heating.boughtIn}>
          {device.boughtIn}
        </Value>
        <Value icon={ShieldCheck} label={heating.warranty}>
          {device.warrantyValid ? heating.valid : heating.over}
        </Value>
      </dl>
    </Card>
  );
}

function Value(props: {
  icon: LucideIcon;
  label: string;
  isFault?: boolean;
  children: string | number;
}) {
  return (
    <div data-fault={props.isFault || undefined}>
      <props.icon size={19} />
      <dt>{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  );
}
