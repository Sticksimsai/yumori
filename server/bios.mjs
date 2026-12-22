/** The whole sentences of a text that fit in `max` characters: a character launched without a bio gets the start of its look, never cut mid-word. */
export const sentences = (text, max) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max), end = cut.lastIndexOf(". ");
  return end > 20 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`.slice(0, max);
};
