/** The color behind each drawing: pale, and far from the color of the drawing. */
const red = '#fde7e6', green = '#eaf3dc', sky = '#dff0f3', sun = '#fdeecb', blue = '#e3ecfb', sand = '#f7e6d8', lilac = '#eee8f8', mint = '#dcf2e8';
export const TINTS: Record<string, string> = {
  paris: sky, london: sand, 'new-york': sun, chicago: lilac, tokyo: blue, kyoto: green, rome: sky, florence: mint, bangkok: lilac, 'kuala-lumpur': sand,
  dubai: sun, 'abu-dhabi': red, barcelona: blue, madrid: green, bali: sun, phuket: sand, istanbul: mint, athens: blue, 'hong-kong': lilac, singapore: red,
  cancun: sky, 'punta-cana': sand, seoul: mint, osaka: red, 'los-angeles': sun, 'las-vegas': lilac, amsterdam: sky, berlin: blue, lisbon: mint, porto: sand,
  miami: mint, orlando: blue, venice: sun, milan: lilac, prague: green, budapest: sand, hanoi: red, 'ho-chi-minh-city': sky, sydney: sand, melbourne: blue,
  santorini: sun, mykonos: red, oahu: red, maui: lilac, marrakech: sky, cairo: lilac, dublin: sun, edinburgh: green, 'rio-de-janeiro': sun, 'buenos-aires': green, vacations: sky,
  'san-francisco': sun,
  'vienna': sky,
};
/** What each drawing shows. */
export const ART: Record<string, string> = {
  paris: 'the Eiffel Tower', london: 'the clock tower of Westminster', 'new-york': 'the Statue of Liberty', chicago: 'the lakefront skyline with Willis Tower', tokyo: 'Tokyo Tower', kyoto: 'red torii gates', rome: 'the Colosseum', florence: 'the cathedral and its dome', bangkok: 'the temple Wat Arun', 'kuala-lumpur': 'the Petronas Towers',
  dubai: 'the Burj Khalifa', 'abu-dhabi': 'the Sheikh Zayed Grand Mosque', barcelona: 'the Sagrada Familia', madrid: 'the gate Puerta de Alcalá', bali: 'a lake temple with a tiered roof', phuket: 'a longtail boat and limestone rocks', istanbul: 'a mosque with six minarets', athens: 'the Parthenon', 'hong-kong': 'a red-sail junk and the harbor towers', singapore: 'Marina Bay Sands',
  cancun: 'a Maya temple by the sea', 'punta-cana': 'a beach with palms and a parasol', seoul: 'the gate of a royal palace', osaka: 'Osaka Castle', 'los-angeles': 'palms and an observatory on the hill', 'las-vegas': 'a neon sign and dice', amsterdam: 'canal houses', berlin: 'the Brandenburg Gate', lisbon: 'a yellow tram', porto: 'the iron bridge over the Douro',
  miami: 'an Art Deco hotel and palms', orlando: 'a roller coaster and a big wheel', venice: 'a gondola on a canal', milan: 'the cathedral', prague: 'the towers of Charles Bridge', budapest: 'the Parliament', hanoi: 'the gate of the Temple of Literature', 'ho-chi-minh-city': 'the cathedral and a scooter', sydney: 'the Opera House', melbourne: 'a tram and the station dome',
  santorini: 'white houses with blue domes', mykonos: 'windmills', oahu: 'Diamond Head and a surfboard', maui: 'a whale in front of the volcano', marrakech: 'the Koutoubia minaret', cairo: 'the pyramids', dublin: 'a stone bridge and a row of doors', edinburgh: 'the castle on its rock', 'rio-de-janeiro': 'Christ the Redeemer and Sugarloaf', 'buenos-aires': 'the Obelisk', vacations: 'a suitcase, a sun hat and a plane',
  'san-francisco': "the Golden Gate Bridge",
  'vienna': "the cathedral with its tiled roof",
};
