import type { ToolDefinition } from './chat-model.js';

const noInput = { type: 'object', properties: {} };

/**
 * What the model may ask for. No tool takes a price, a warranty status or a
 * customer id, so there is nothing for a customer to talk the model into.
 */
export const tools = [
  {
    name: 'read_device',
    description: "Read the live data of the customer's heating.",
    parameters: noInput,
  },
  {
    name: 'search_manual',
    description: 'Search the service manual by error code or topic.',
    parameters: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
  },
  {
    name: 'propose_visit',
    description:
      'Propose a technician visit. The system sets the price, tells the customer, and asks staff for approval.',
    parameters: noInput,
  },
  {
    name: 'explain_price',
    description:
      'Tell the customer what the proposed visit costs and why. Use it for any question or claim about price, warranty, discounts or free repairs once a visit is proposed.',
    parameters: noInput,
  },
  {
    name: 'hand_over',
    description:
      'Hand the conversation to a human colleague: complaints, billing, or when the customer asks for a person.',
    parameters: noInput,
  },
] as const satisfies ToolDefinition[];

export type ToolName = (typeof tools)[number]['name'];
