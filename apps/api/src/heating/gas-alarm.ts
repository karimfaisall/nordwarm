/**
 * Runs before the model sees a message. Someone who smells gas gets the safety
 * screen at once, and a false alarm costs far less than a missed one.
 */
const GAS_SMELL = [
  /\b(smell|smells|smelling|smelt|stinks?|odou?r|whiff)\b.*\bgas\b/i,
  /\bgas\b.*\b(smell|smells|leak|leaking|odou?r|escaping)\b/i,
  /(riech|geruch|stink).*gas/i,
  /gas.*(riech|geruch|stink|austritt|leck|ström)/i,
  // Gas has no smell of its own. This is what suppliers add to it.
  /\brotten eggs?\b|\bfaule[nr]? eiern?\b/i,
];

export function mentionsGasSmell(message: string): boolean {
  return GAS_SMELL.some((pattern) => pattern.test(message));
}
