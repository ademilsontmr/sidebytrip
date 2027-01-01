# Data

`src/data/places.json` is written by `scripts/make-places.py` from files downloaded by hand from the official sources. Each number keeps its source, address and period. The page `/methodology/` lists them all for readers.

Comparison texts are in `src/data/pairs.json` and place texts in `src/data/about.json`. Numbers are written as `{paris.hot}` or `{miami+orlando.km}` and are filled from the data, so a text never disagrees with its table.

`data/places-queue.json` comes from the same program: the next places of the daily routine, with every number ready (table `Q`). A place leaves it when the routine publishes it.

Left out, because no source we could check has it:

- Rain in Santorini and Mykonos.
- Wet days in Kyoto and Punta Cana, and the average high of March in Venice.
- Passengers of Noi Bai (Hanoi) and Ezeiza (Buenos Aires). In the queue: Mexico City, Gimhae (Busan), Santiago, Beijing Capital, Cartagena, Shanghai Pudong, Hiroshima, Perth, Siem Reap, New Chitose (Sapporo) and Fukuoka.
- US government rates for Santorini, Mykonos and Punta Cana.
- Population of Kyoto and Punta Cana.

Not measured the same way (the pages say so):

- US airports count boardings only. Melbourne airport is for the year to June 2025.
- Weather averages of Bali and Rio de Janeiro are for 1961 to 1990, and of Athens for 1955 to 1997.

To review each year: US rates (October for the mainland), airport passengers, State Department levels, UNESCO list (July).
