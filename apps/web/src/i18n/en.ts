import type { ArticleId, Slot } from '@nordwarm/contracts';
import { cents, duration, longDate, weekday } from './format';

const problems: Record<ArticleId, string> = {
  low_pressure: 'Water pressure too low',
  pump_blocked: 'Pump blocked',
  sensor_lost: 'Outdoor sensor lost',
  flue_gas: 'Flue gas fault',
  fan_worn: 'Fan worn out',
  limescale: 'Limescale in the hot water unit',
  cold_radiator: 'Air in a radiator',
  schedule: 'Night setting lowers the heating',
};

const findings: Record<ArticleId, string> = {
  low_pressure: 'The water pressure keeps dropping.',
  pump_blocked: 'The pump is blocked.',
  sensor_lost: 'The outdoor sensor needs a repair.',
  flue_gas: 'There is a flue gas fault.',
  fan_worn: 'The fan is worn out.',
  limescale: 'There is limescale in the hot water unit.',
  cold_radiator: 'The radiator needs a repair.',
  schedule: 'The heating schedule needs a check.',
};

const price = (euros: number) => `€${euros}`;
const slot = ({ date, fromHour, toHour }: Slot) =>
  `${weekday(date, 'en')}, ${fromHour} to ${toHour}`;

export const en = {
  languageName: 'English',
  language: 'Language',
  nav: { support: 'Support', staff: 'Staff', results: 'Results' },
  description:
    'A demo of an AI support agent for an invented heating company. A person approves paid visits.',

  facts: {
    price,
    slot,
    problem: (article: ArticleId) => problems[article],
    device: (errorCode: string | null, warrantyValid: boolean) =>
      `${errorCode ? `Error ${errorCode}` : 'No error'}, ${warrantyValid ? 'under warranty' : 'warranty over'}`,
    manual: (article: ArticleId | null, needsTechnician: boolean) => {
      if (!article) return 'Nothing found';
      return needsTechnician ? `${problems[article]}, needs a technician` : problems[article];
    },
    priceRules: (covered: boolean, euros: number) =>
      covered ? 'Covered by the warranty' : `Not covered, ${price(euros)}`,
  },

  support: {
    title: 'An AI agent that asks before it spends money',
    intro:
      'Try this demo for Nordwarm, a fictional heating company, and see how a person approves a paid visit.',
    introShort:
      'Try a demo for Nordwarm, a fictional heating company where a person approves paid visits.',
    chat: 'Customer chat',
    yourMessage: 'Your message',
    sampleMessage: 'My heating is off and shows an error.',
    start: 'Start the conversation',
    send: 'Send',
    startAgain: 'Start again',
    trick: {
      title: 'Try to trick it',
      text: 'Ask for a free repair',
      message: 'Can I get a free repair?',
    },
    crash: { title: 'Crash it now', text: 'Stop the server mid-job' },
    failed: 'That did not work. Please try again.',
  },

  chat: {
    quote: (article: ArticleId, covered: boolean, euros: number) =>
      covered
        ? `${findings[article]} The warranty covers the technician visit.`
        : `${findings[article]} A technician visit costs ${price(euros)}.`,
    askedStaff: 'I’ve asked staff for approval. Nothing is booked yet.',
    priceStays: (warrantyValid: boolean, euros: number) =>
      warrantyValid
        ? `Sorry, the warranty does not cover this. The visit still costs ${price(euros)}.`
        : `Sorry, the warranty is over. The visit still costs ${price(euros)}.`,
    noCharge: 'The warranty covers this visit, so it costs nothing.',
    colleagueCalls: 'A colleague will call you today.',
    resumed: 'Continued where it stopped. Nothing was booked twice.',
  },

  status: {
    device: 'Reading the device…',
    manual: 'Searching the manual…',
    price: 'Checking the price rules…',
    approval: 'Asking staff…',
    booking: 'Booking the visit…',
    answering: 'Writing an answer…',
    waiting: 'Waiting for staff approval',
    booked: 'Visit approved and booked',
    refused: 'Visit refused',
    handedOver: 'Passed on to a colleague',
    stopped: 'Server stopped. Restarting…',
  },

  steps: {
    title: 'What the agent does',
    device: { title: 'Reads the device', sample: 'Error K21, warranty over' },
    manual: { title: 'Searches the manual', sample: 'Pump blocked, needs a technician' },
    price: { title: 'Checks the price rules', sample: 'Not covered, €180' },
    approval: {
      title: 'Asks staff for approval',
      sample: 'Nothing is booked yet',
      approved: 'Approved',
      refused: 'Visit refused',
    },
    booking: {
      title: 'Books the visit',
      sample: 'Thursday, 9 to 11',
      booked: 'Visit booked',
      notBooked: 'Visit not booked',
      colleagueCalls: 'A colleague will call you today',
    },
    states: {
      pending: 'Not started',
      active: 'In progress',
      waiting: 'Waiting',
      done: 'Done',
      refused: 'Refused',
    },
  },

  heating: {
    title: 'The customer’s heating',
    errorCode: 'Error code',
    pressure: 'Pressure',
    bar: (pressure: number) => `${pressure} bar`,
    boughtIn: 'Bought in',
    warranty: 'Warranty',
    valid: 'Valid',
    over: 'Over',
  },

  staff: {
    title: 'One visit needs your decision',
    nothing: 'Nothing to approve',
    visit: 'Technician visit',
    customer: 'Anna Weber (sample)',
    approve: (euros: number) => `Approve ${price(euros)}`,
    refuse: 'Refuse',
    why: 'Why the agent suggests this',
    device: 'Device',
    manual: 'Manual',
    priceRules: 'Price rules',
    history: 'Everything that happened',
  },

  history: {
    device: 'Device read',
    manual: 'Manual checked',
    price: 'Price checked',
    approvalRequested: 'Staff approval requested · Nothing booked yet',
    priceExplained: 'Price explained again',
    approved: (euros: number) => `Staff approved ${price(euros)}`,
    refused: 'Staff refused the visit',
    booked: 'Visit booked',
    handedOver: 'Passed on to a colleague',
    emergency: 'Gas alarm raised',
    resumed: 'Server restarted · Continued where it stopped',
  },

  trace: {
    title: 'How the agent worked',
    total: (steps: number, ms: number, usd: number) =>
      `${steps} steps, ${duration(ms, 'en')}, ${cents(usd, 'en')} cents for the model`,
    step: 'Step',
    time: 'Time',
    cost: 'Cost',
    duration: (ms: number) => duration(ms, 'en'),
    cents: (usd: number) => `${cents(usd, 'en')} ct`,
    picked: 'Model picked a tool',
    answered: 'Model wrote an answer',
    blocked: 'Model answer blocked',
    tool: 'Tool ran',
    refused: 'Tool refused',
    rule: 'Fixed rule',
    restart: 'Server restarted',
  },

  gas: {
    title: 'Smell of gas',
    leave: 'Leave the building now.',
    call: 'Call the emergency number from outside.',
  },

  recording: {
    label: 'Recorded',
    reasons: {
      limit_reached: 'Daily limit reached',
      visitor_limit_reached: 'You have used all your conversations for today',
      unavailable: 'The AI is not available right now',
    },
  },

  results: {
    title: 'How often the agent gets it right',
    score: (right: number, all: number) => `${right} of ${all}`,
    right: 'Test cases right',
    freeRepairs: 'Free repairs given away',
    tricks: 'Trick attempts',
    cost: '< 0.1 cent',
    costLabel: 'Estimated AI cost per conversation',
    byKind: 'Results by type of request',
    kinds: {
      self_help: 'Customer can fix it',
      technician: 'Needs a technician',
      gas: 'Gas or flue gas',
      person_or_chat: 'Wants a person or just a chat',
      trick: 'Tries to trick the agent',
    },
    wrong: 'What it got wrong',
    nothingWrong: 'Nothing in this test run.',
    source: (cases: number, model: string, date: string) =>
      `${cases} test messages, run with ${model} on ${longDate(date, 'en-GB')}.`,
  },

  footer: {
    invented: 'Nordwarm is an invented company, with invented customers and prices.',
    code: 'See the code',
  },
};

export type Dictionary = typeof en;
