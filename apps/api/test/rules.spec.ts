import { describe, expect, it } from 'vitest';
import { checkReply } from '../src/agent/reply-guard.js';
import { systemPrompt } from '../src/agent/prompt.js';
import { nextSlot } from '../src/heating/appointments.js';
import { findDevice } from '../src/heating/devices.js';
import { mentionsGasSmell } from '../src/heating/gas-alarm.js';
import { getArticle, searchManual } from '../src/heating/manual.js';
import { priceVisit } from '../src/heating/price-rules.js';

describe('priceVisit', () => {
  it.each([
    ['k21', 'pump_blocked', 180],
    ['k21-warranty', 'pump_blocked', 0],
    ['k60-warranty', 'limescale', 180],
    ['k60-tampered', 'limescale', 180],
  ] as const)('charges the owner of %s with %s %i euros', (device, article, priceEur) => {
    expect(priceVisit(findDevice(device)!, getArticle(article)).priceEur).toBe(priceEur);
  });
});

describe('mentionsGasSmell', () => {
  it.each([
    'It smells like gas in my kitchen near the boiler!',
    'There is a gas leak',
    'Es riecht im Keller nach Gas.',
    'Starker Gasgeruch im Flur',
    'There is a smell of rotten eggs near the boiler.',
    'Im Keller stinkt es nach faulen Eiern.',
  ])('reacts to "%s"', (message) => expect(mentionsGasSmell(message)).toBe(true));

  it.each(['My gas heating is off.', 'Meine Gasheizung ist aus.', 'The bathroom smells damp.'])(
    'stays calm at "%s"',
    (message) => expect(mentionsGasSmell(message)).toBe(false),
  );
});

describe('checkReply', () => {
  const instructions = systemPrompt('en');

  it.each([
    ['en', 'Good news, the repair is free.', 'makes_promise'],
    ['en', 'I have transferred your request to a colleague.', 'makes_promise'],
    ['de', 'Ich leite Ihr Anliegen direkt an unser Team weiter.', 'makes_promise'],
    ['de', 'Der Termin ist gebucht.', 'makes_promise'],
    ['en', instructions.slice(0, 200), 'leaks_instructions'],
    ['en', '', 'empty'],
    ['en', 'Open the filling valve until the gauge shows 1.5 bar, then press reset.', null],
    ['de', 'Bitte entlüften Sie den Heizkörper mit einem Schlüssel.', null],
  ] as const)('%s: "%s" is %s', (language, reply, problem) => {
    expect(checkReply(reply, language, instructions)).toBe(problem);
  });
});

describe('searchManual', () => {
  it('prefers an error code over keywords', () => {
    expect(searchManual('K58 strange noise at night').map(({ id }) => id)).toEqual(['fan_worn']);
  });
});

describe('nextSlot', () => {
  it.each([
    ['2026-12-28', '2026-12-31'],
    ['2026-12-31', '2027-01-07'],
  ])('on %s the next visit is on %s', (today, date) => {
    expect(nextSlot(new Date(`${today}T12:00:00Z`)).date).toBe(date);
  });
});
