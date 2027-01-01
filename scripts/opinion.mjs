// "Acura recommends premium gas" is a fact about the maker, so the word alone is allowed.
// The site is neutral: it shows facts and what they mean, and never says what to buy or how good a product is.
const WORDS = [
  "we (?:recommend|like|love|prefer|think|believe|would|suggest)", "our (?:pick|choice|recommendation|favorite|verdict|advice|answer)", "(?:is|are) (?:highly )?recommended\\b", "(?:the|a) recommendation", "(?:best|worst)(?! (?:buy|western))",
  "(?:better|smarter|safer|wiser|good|great|sensible|smart|strong|poor|bad|right|wrong|easy|obvious|natural|logical|clear) (?:buy|choice|pick|deal|value|bet|bargain|answer|purchase)",
  "(?:better|nicer) (?:car|bike|motorcycle|food|suv|truck|van|sedan|machine|option|tool|fit|match)", "bargain", "overpriced", "underrated", "worth (?:it|buying|paying|the (?:money|extra|price|wait))", "(?:deserves?|earns?) (?:a|its|your)",
  "(?:choose|buy|pick|get|skip|avoid|take|prefer|consider|try|go for|go with|go to|move up to|step up to|look at|start with) (?:the|a|an|this|it) (?=[A-Z0-9])", "(?:buy|skip|avoid|choose) (?:it|this one)\\b", "look elsewhere", "should (?:buy|choose|get|pick|skip|consider|avoid|try|look at)",
  "makes? (?:more|the most|little|no|good|perfect) sense", "(?:excellent|perfect|ideal|impressive|disappointing|fantastic|amazing|superb|wonderful|terrible|awful|brilliant|gorgeous|beautiful|ugly|boring|unbeatable|outstanding|remarkable)", "unfortunately|sadly|happily|luckily", "to beat\\b", "the one to (?:buy|get|have)", "well served", "money well spent|keep the money|waste of money",
];
export const OPINION = new RegExp(`\\b(?:${WORDS.join('|')})`, 'gi');
/** The words of opinion in a text. Names are kept: "Consider the CR-V" is caught, "consider the distance" is not. */
export const opinions = (t) => [...t.matchAll(OPINION)].map((m) => ({ word: m[0].trim(), index: m.index })).filter(({ word, index }) => {
  const v = word.toLowerCase(); if (!/^(choose|buy|pick|get|skip|avoid|take|prefer|consider|try|go for|go with|go to|move up to|step up to|look at|start with) (the|a|an|this|it)$/.test(v) || /^(buy|skip|avoid|choose) it$/.test(v)) return true;
  return /^\s+[A-Z0-9]/.test(t.slice(index + word.length));
}).map((x) => x.word);
