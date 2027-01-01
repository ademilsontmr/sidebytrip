#!/usr/bin/env python3
"""Writes src/data/places.json from the public files named in docs/data.md.
Usage: python3 scripts/make-places.py <folder with the downloaded files>
No figure is typed here when its source is a file. The few read on a web page carry their address.
Places that are not on the site yet go to data/places-queue.json, where the daily routine takes them from."""
import csv, json, math, re, sys, zipfile, glob, collections, xml.etree.ElementTree as E
D = sys.argv[1].rstrip('/') + '/'
OUT = __file__.rsplit('/', 2)[0] + '/src/data/places.json'
MON = 'JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split()

def km(a, b, c, e):
    a, b, c, e = map(math.radians, (a, b, c, e))
    return 6371.0088 * 2 * math.asin(math.sqrt(math.sin((c - a) / 2) ** 2 + math.cos(a) * math.cos(c) * math.sin((e - b) / 2) ** 2))
def xlsx(f, sheet=1):
    z = zipfile.ZipFile(f); ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    ss = [''.join(t.text or '' for t in s.iter(ns + 't')) for s in E.fromstring(z.read('xl/sharedStrings.xml'))]
    def col(r):
        n = 0
        for ch in re.match('[A-Z]+', r).group(): n = n * 26 + ord(ch) - 64
        return n - 1
    for _, r in E.iterparse(z.open(f'xl/worksheets/sheet{sheet}.xml')):
        if r.tag != ns + 'row': continue
        o = {}
        for c in r.iter(ns + 'c'):
            v = c.findtext(ns + 'v')
            if v is not None: o[col(c.get('r'))] = ss[int(v)] if c.get('t') == 's' else v
        yield o; r.clear()

# id | name | country | region | latitude | longitude of the center | words people type
P = [l.split('|') for l in '''paris|Paris|France|Europe|48.8566|2.3522|eiffel louvre cdg
london|London|United Kingdom|Europe|51.5074|-0.1278|england uk big ben lhr
new-york|New York|United States|United States|40.7580|-73.9855|nyc new york city manhattan usa jfk
chicago|Chicago|United States|United States|41.8837|-87.6325|illinois usa ord
tokyo|Tokyo|Japan|Asia|35.6812|139.7671|hnd
kyoto|Kyoto|Japan|Asia|35.0116|135.7681|
rome|Rome|Italy|Europe|41.9028|12.4964|roma vatican colosseum fco
florence|Florence|Italy|Europe|43.7696|11.2558|firenze tuscany
bangkok|Bangkok|Thailand|Asia|13.7563|100.5018|krung thep bkk
kuala-lumpur|Kuala Lumpur|Malaysia|Asia|3.1478|101.6953|kl kul petronas
dubai|Dubai|United Arab Emirates|Middle East and Africa|25.2048|55.2708|uae dxb
abu-dhabi|Abu Dhabi|United Arab Emirates|Middle East and Africa|24.4539|54.3773|uae auh
barcelona|Barcelona|Spain|Europe|41.3874|2.1686|catalonia bcn
madrid|Madrid|Spain|Europe|40.4168|-3.7038|mad
bali|Bali|Indonesia|Asia|-8.65|115.2167|denpasar ubud dps island
phuket|Phuket|Thailand|Asia|7.8804|98.3923|hkt island patong
istanbul|Istanbul|Turkey|Europe|41.0082|28.9784|turkiye constantinople ist
athens|Athens|Greece|Europe|37.9755|23.7348|acropolis ath
hong-kong|Hong Kong|Hong Kong|Asia|22.2819|114.1581|hk hkg china
singapore|Singapore|Singapore|Asia|1.2897|103.8501|sin changi
cancun|Cancún|Mexico|Latin America|21.1619|-86.8515|cancun yucatan riviera maya cun
punta-cana|Punta Cana|Dominican Republic|Latin America|18.5820|-68.4055|puj caribbean
seoul|Seoul|South Korea|Asia|37.5665|126.9780|icn korea
osaka|Osaka|Japan|Asia|34.6937|135.5023|kix
los-angeles|Los Angeles|United States|United States|34.0522|-118.2437|la lax california usa hollywood
las-vegas|Las Vegas|United States|United States|36.1147|-115.1728|vegas nevada usa strip
amsterdam|Amsterdam|Netherlands|Europe|52.3731|4.8922|holland ams
berlin|Berlin|Germany|Europe|52.5200|13.4050|ber
lisbon|Lisbon|Portugal|Europe|38.7078|-9.1366|lisboa lis
porto|Porto|Portugal|Europe|41.1496|-8.6110|oporto opo
miami|Miami|United States|United States|25.7743|-80.1937|florida usa mia south beach
orlando|Orlando|United States|United States|28.5383|-81.3792|florida usa mco disney
venice|Venice|Italy|Europe|45.4343|12.3388|venezia vce
milan|Milan|Italy|Europe|45.4642|9.1900|milano mxp
prague|Prague|Czechia|Europe|50.0875|14.4213|praha czech republic prg
budapest|Budapest|Hungary|Europe|47.4979|19.0402|bud
hanoi|Hanoi|Vietnam|Asia|21.0285|105.8542|ha noi han
ho-chi-minh-city|Ho Chi Minh City|Vietnam|Asia|10.7769|106.7009|saigon hcmc sgn
sydney|Sydney|Australia|Oceania|-33.8688|151.2093|opera house syd
melbourne|Melbourne|Australia|Oceania|-37.8136|144.9631|victoria mel
santorini|Santorini|Greece|Europe|36.4166|25.4324|thira oia island jtr
mykonos|Mykonos|Greece|Europe|37.4467|25.3289|island jmk cyclades
oahu|Oahu|United States|United States|21.3069|-157.8583|honolulu waikiki hawaii island hnl usa
maui|Maui|United States|United States|20.8893|-156.4729|hawaii island ogg kahului usa
marrakech|Marrakech|Morocco|Middle East and Africa|31.6258|-7.9891|marrakesh rak
cairo|Cairo|Egypt|Middle East and Africa|30.0444|31.2357|pyramids giza cai
dublin|Dublin|Ireland|Europe|53.3478|-6.2597|dub
edinburgh|Edinburgh|United Kingdom|Europe|55.9533|-3.1883|scotland uk edi
rio-de-janeiro|Rio de Janeiro|Brazil|Latin America|-22.9068|-43.1729|rio gig copacabana
buenos-aires|Buenos Aires|Argentina|Latin America|-34.6037|-58.3816|eze palermo'''.split('\n')]

# --- The queue: places that are ready and wait for the daily routine (docs/daily.md), in order. Two lines each: the same as above, then
# closest place to compare | station in the NOAA file, or WMO:<city id> | its name | US rate | airport and its Eurostat code | its name
Q = '''san-francisco|San Francisco|United States|United States|37.7879|-122.4075|sf sfo california golden gate
los-angeles|SAN_FRANCISCO_INTL_AP|San Francisco International Airport|US:San Francisco|SFO|San Francisco
vienna|Vienna|Austria|Europe|48.2082|16.3738|wien vie
prague|Wien_Hohe_Warte|Vienna Hohe Warte|AUSTRIA;VIENNA|VIE:AT_LOWW|Vienna
washington-dc|Washington, DC|United States|United States|38.8895|-77.0353|dca capital white house
new-york|WASHINGTON_REAGAN_AP|Washington Reagan National Airport|US:District of Columbia|DCA|Ronald Reagan Washington National
munich|Munich|Germany|Europe|48.1374|11.5755|munchen muc bavaria
berlin|Muenchen-Stadt|Munich City|GERMANY;MUNICH|MUC:DE_EDDM|Munich
mexico-city|Mexico City|Mexico|Latin America|19.4326|-99.1332|cdmx mex
cancun|Tacubaya|Tacubaya|MEXICO;MEXICO CITY, D.F.|MEX|Mexico City Benito Juárez
stockholm|Stockholm|Sweden|Europe|59.3293|18.0686|arn
amsterdam|Stockholm_Observatoriekullen|Stockholm Observatory|SWEDEN;STOCKHOLM|ARN:SE_ESSA|Stockholm Arlanda
cape-town|Cape Town|South Africa|Middle East and Africa|-33.9249|18.4241|cpt
marrakech|CapeTown|Cape Town|SOUTH AFRICA;CAPE TOWN|CPT|Cape Town
boston|Boston|United States|United States|42.3555|-71.0605|bos massachusetts
new-york|BOSTON_LOGAN_INTL_AP|Boston Logan Airport|US:Boston / Cambridge|BOS|Boston Logan
brussels|Brussels|Belgium|Europe|50.8467|4.3525|bruxelles bru
paris|UCCLE|Uccle|BELGIUM;BRUSSELS|BRU:BE_EBBR|Brussels
chiang-mai|Chiang Mai|Thailand|Asia|18.7883|98.9853|cnx
bangkok|ChiangMai|Chiang Mai|THAILAND;CHIANG MAI|CNX|Chiang Mai
nice|Nice|France|Europe|43.6961|7.2718|french riviera cote d'azur nce
barcelona|NICE|Nice|FRANCE;NICE|NCE:FR_LFMN|Nice Côte d'Azur
new-orleans|New Orleans|United States|United States|29.9584|-90.0644|nola msy louisiana french quarter
miami|NEW_ORLEANS_INTL_AP|New Orleans International Airport|US:New Orleans|MSY|Louis Armstrong New Orleans
busan|Busan|South Korea|Asia|35.1796|129.0756|pus
seoul|Busan|Busan|KOREA, SOUTH;BUSAN|PUS|Gimhae
seville|Seville|Spain|Europe|37.3861|-5.9926|sevilla svq andalusia
madrid|SEVILLASANPABLO|Seville San Pablo|SPAIN;SEVILLE|SVQ:ES_LEZL|Seville
seattle|Seattle|United States|United States|47.6080|-122.3350|sea washington
san-francisco|SEATTLE_TACOMA_INTL_AP|Seattle-Tacoma Airport|US:Seattle|SEA|Seattle-Tacoma
reykjavik|Reykjavik|Iceland|Europe|64.1466|-21.9426|iceland kef
edinburgh|Reykjavik|Reykjavik|ICELAND;REYKJAVIK|KEF:IS_BIKF|Keflavik
brisbane|Brisbane|Australia|Oceania|-27.4698|153.0251|bne queensland
sydney|BrisbaneAero|Brisbane Airport|AUSTRALIA;BRISBANE|BNE|Brisbane
copenhagen|Copenhagen|Denmark|Europe|55.6761|12.5683|kobenhavn cph
amsterdam|WMO:190||DENMARK;COPENHAGEN|CPH:DK_EKCH|Copenhagen
santiago|Santiago|Chile|Latin America|-33.4378|-70.6505|scl chile
buenos-aires|Quintanormalsantiago|Quinta Normal|CHILE;SANTIAGO|SCL|Santiago Arturo Merino Benítez
san-diego|San Diego|United States|United States|32.7157|-117.1611|san california
los-angeles|SAN_DIEGO_LINDBERGH_FLD|San Diego Lindbergh Field|US:San Diego|SAN|San Diego
zurich|Zurich|Switzerland|Europe|47.3769|8.5417|zrh
milan|ZuerichFluntern|Zurich Fluntern|SWITZERLAND;ZURICH|ZRH:CH_LSZH|Zurich
beijing|Beijing|China|Asia|39.9042|116.4074|pek china
seoul|BEIJING|Beijing|CHINA;BEIJING|PEK|Beijing Capital
krakow|Krakow|Poland|Europe|50.0614|19.9366|cracow krk
prague|WMO:27||POLAND;KRAKOW|KRK:PL_EPKK|Krakow John Paul II
valencia|Valencia|Spain|Europe|39.4699|-0.3763|vlc
barcelona|VALENCIA|Valencia|SPAIN;VALENCIA|VLC:ES_LEVC|Valencia
philadelphia|Philadelphia|United States|United States|39.9526|-75.1652|phl philly
new-york|PHILADELPHIA_INTL_AP|Philadelphia International Airport|US:Philadelphia|PHL|Philadelphia
cartagena|Cartagena|Colombia|Latin America|10.4236|-75.5483|ctg colombia
cancun|Aeropuerto_Rafael_Nunez|Rafael Núñez Airport|COLOMBIA;CARTAGENA|CTG|Rafael Núñez
oslo|Oslo|Norway|Europe|59.9139|10.7522|osl
stockholm|OSLO_BLINDERN|Oslo Blindern|NORWAY;OSLO|OSL:NO_ENGM|Oslo Gardermoen
shanghai|Shanghai|China|Asia|31.2304|121.4737|pvg china
hong-kong|SHANGHAI__BAOSHAN|Shanghai Baoshan|CHINA;SHANGHAI|PVG|Shanghai Pudong
hiroshima|Hiroshima|Japan|Asia|34.3853|132.4553|hij
kyoto|Hiroshima|Hiroshima|JAPAN;HIROSHIMA|HIJ|Hiroshima
nashville|Nashville|United States|United States|36.1627|-86.7816|bna tennessee
new-orleans|NASHVILLE_INTL_AP|Nashville International Airport|US:Nashville|BNA|Nashville
geneva|Geneva|Switzerland|Europe|46.2044|6.1432|geneve gva
zurich|GeneveCointrin|Geneva Cointrin|SWITZERLAND;GENEVA|GVA:CH_LSGG|Geneva
malaga|Malaga|Spain|Europe|36.7213|-4.4214|agp costa del sol
seville|MALAGAAEROPUERTO|Málaga Airport|SPAIN;MALAGA|AGP:ES_LEMG|Málaga Costa del Sol
perth|Perth|Australia|Oceania|-31.9523|115.8613|per
melbourne|PerthMetro|Perth Metro|AUSTRALIA;PERTH|PER|Perth
denver|Denver|United States|United States|39.7392|-104.9903|den colorado
las-vegas|DENVER-STAPLETON|Denver Stapleton|US:Denver / Aurora|DEN|Denver
helsinki|Helsinki|Finland|Europe|60.1699|24.9384|hel
stockholm|HelsinkiKaisaniemi|Helsinki Kaisaniemi|FINLAND;HELSINKI|HEL:FI_EFHK|Helsinki
siem-reap|Siem Reap|Cambodia|Asia|13.3671|103.8448|angkor wat sai
bangkok|WMO:347||CAMBODIA;SIEM REAP|SAI|Siem Reap-Angkor
sapporo|Sapporo|Japan|Asia|43.0618|141.3545|cts hokkaido
tokyo|Sapporo|Sapporo|JAPAN;SAPPORO|CTS|New Chitose
austin|Austin|United States|United States|30.2672|-97.7431|aus texas
new-orleans|AUSTIN-CAMP_MABRY|Austin Camp Mabry|US:Austin|AUS|Austin-Bergstrom
hamburg|Hamburg|Germany|Europe|53.5511|9.9937|ham
berlin|Hamburg-Fuhlsbuettel|Hamburg Fuhlsbüttel|GERMANY;HAMBURG|HAM:DE_EDDH|Hamburg
warsaw|Warsaw|Poland|Europe|52.2297|21.0122|warszawa waw
krakow|WMO:24||POLAND;WARSAW|WAW:PL_EPWA|Warsaw Chopin
charleston|Charleston|United States|United States|32.7765|-79.9311|chs south carolina
new-orleans|CHARLESTON_INTL_AP|Charleston International Airport|US:SC/Charleston|CHS|Charleston
fukuoka|Fukuoka|Japan|Asia|33.5902|130.4017|fuk
osaka|Fukuoka|Fukuoka|JAPAN;FUKUOKA|FUK|Fukuoka
lyon|Lyon|France|Europe|45.7640|4.8357|lys
paris|LYON_BRON|Lyon Bron|FRANCE;LYON|LYS:FR_LFLL|Lyon Saint-Exupéry
riga|Riga|Latvia|Europe|56.9496|24.1052|rix
helsinki|RigaLu|Riga|LATVIA;RIGA|RIX:LV_EVRA|Riga
tallinn|Tallinn|Estonia|Europe|59.4370|24.7536|tll
riga|Tallinn-Harku|Tallinn Harku|ESTONIA;TALLINN|TLL:EE_EETN|Tallinn
phoenix|Phoenix|United States|United States|33.4484|-112.0740|phx arizona
las-vegas|PHOENIX_SKY_HARBOR_INTL_AP|Phoenix Sky Harbor Airport|US:Phoenix / Scottsdale|PHX|Phoenix Sky Harbor
san-antonio|San Antonio|United States|United States|29.4241|-98.4936|sat texas alamo
austin|SAN_ANTONIO_INTL_AP|San Antonio International Airport|US:San Antonio|SAT|San Antonio
atlanta|Atlanta|United States|United States|33.7490|-84.3880|atl georgia
new-orleans|ATLANTA_HARTSFIELD_INTL_AP|Atlanta Hartsfield Airport|US:Atlanta|ATL|Hartsfield-Jackson Atlanta
portland|Portland|United States|United States|45.5152|-122.6784|pdx oregon
seattle|PORTLAND_INTL_AP|Portland International Airport|US:OR/Portland|PDX|Portland'''.split('\n'); READY = {}
for x, y in zip(Q[::2], Q[1::2]): P.append(x.split('|')); READY[P[-1][0]] = y.split('|')

# --- Climate: the WMO normals kept by NOAA, and the national service or the WMO where that file has no station.
NCEI = 'https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/6.6/'
ST = dict(l.split(':') for l in '''paris:PARIS_MONTSOURIS
london:London
new-york:NEW_YORK_CNTRL_PK_TWR
chicago:CHICAGO_MIDWAY_AP
tokyo:Tokyo
rome:Roma_Fiumicino
florence:Firenze_Peretola
bangkok:BangkokMetropolis
kuala-lumpur:Subang
dubai:DubaiIntlAirport
abu-dhabi:AbuDhabiIntlAirport
barcelona:BARCELONAAEROPUERTO
madrid:MADRIDRETIRO
phuket:Phuket
istanbul:Sariyer
hong-kong:HongKongObservatory
singapore:ChangiAirport
punta-cana:PuntaCana
seoul:Seoul
osaka:Osaka
los-angeles:LOS_ANGELES_INTL_AP
las-vegas:LAS_VEGAS_MCCARRAN_AP
amsterdam:AmsterdamSchipholAp
berlin:Berlin-Tempelhof
miami:MIAMI_INTL_AP
orlando:ORLANDO_INTL_AP
venice:Venezia_Tessera
milan:Milano_Linate
prague:PrahaLibus
budapest:BudapestBelterulet
sydney:SydneyObservatoryHill
melbourne:MelbourneOlympicPark
oahu:HONOLULU_INTL_AP
maui:KAHULUI_AP
marrakech:MARRAKECH
cairo:CairoAP
dublin:DublinAirport
buenos-aires:BUENOS_AIRES_OBSERVATORIO'''.split('\n'))
SAY = {'paris': 'Paris Montsouris', 'london': 'London', 'new-york': 'Central Park', 'chicago': 'Chicago Midway Airport', 'tokyo': 'Tokyo', 'rome': 'Rome Fiumicino Airport', 'florence': 'Florence Peretola', 'bangkok': 'Bangkok Metropolis', 'kuala-lumpur': 'Subang', 'dubai': 'Dubai International Airport', 'abu-dhabi': 'Abu Dhabi International Airport', 'barcelona': 'Barcelona Airport', 'madrid': 'Madrid Retiro', 'phuket': 'Phuket', 'istanbul': 'Sarıyer', 'hong-kong': 'Hong Kong Observatory', 'singapore': 'Changi Airport', 'punta-cana': 'Punta Cana', 'seoul': 'Seoul', 'osaka': 'Osaka', 'los-angeles': 'Los Angeles International Airport', 'las-vegas': 'Las Vegas airport', 'amsterdam': 'Amsterdam Schiphol', 'berlin': 'Berlin Tempelhof', 'miami': 'Miami International Airport', 'orlando': 'Orlando International Airport', 'venice': 'Venice Tessera', 'milan': 'Milan Linate', 'prague': 'Prague Libuš', 'budapest': 'Budapest city center', 'sydney': 'Sydney Observatory Hill', 'melbourne': 'Melbourne Olympic Park', 'oahu': 'Honolulu International Airport', 'maui': 'Kahului Airport', 'marrakech': 'Marrakech', 'cairo': 'Cairo Airport', 'dublin': 'Dublin Airport', 'buenos-aires': 'Buenos Aires Observatory'}
for i, r in READY.items():
    if not r[1].startswith('WMO:'): ST[i], SAY[i] = r[1], r[2]
T = {}
for p in 'TMAX TMIN PRCP DP01'.split():
    for r in csv.reader(open(f'{D}n_{p}.csv', encoding='latin1')):
        r = [x.strip() for x in r]
        if r[0] == 'Elem': continue
        try: T.setdefault((r[8], float(r[4]), float(r[5])), {})[p] = [float(x) for x in r[9:21]]
        except ValueError: pass
def f2c(v): return [round((x - 32) / 1.8, 1) for x in v]
def climate(i, la, lo):
    if i in ST:
        d, s = min((km(la, lo, s[1], s[2]), s) for s in T if s[0] == ST[i] and len(T[s]) > 2); assert d < 30, (i, d)
        t = {k: [None if x < -90 else x for x in v] for k, v in T[s].items()}; assert not any(x is None for k, v in t.items() for x in v) or i == 'venice', i; return dict(hi=t['TMAX'], lo=t['TMIN'], rain=t['PRCP'], days=t.get('DP01'), period='1991-2020', wet=1, station=SAY[i], src='NOAA / WMO climate normals', url=NCEI)
    if i in ('lisbon', 'porto'):
        n = {'lisbon': '535', 'porto': '545'}[i]; m = re.search(r'\{"NUM":"' + n + r'"[^{}]*\}', open(D + 'ipma1.html', encoding='utf8', errors='ignore').read()).group(0)
        g = lambda k: [float(re.search(f'"{k}{x}":"([^"]*)"', m).group(1)) for x in MON]
        return dict(hi=g('MTX'), lo=g('MTN'), rain=g('MRR'), days=g('MNDRR1'), period='1991-2020', wet=1, station={'lisbon': 'Lisbon Geophysical Institute', 'porto': 'Porto Pedras Rubras'}[i], src='IPMA (Portugal)', url='https://www.ipma.pt/en/oclima/normais.clima/1991-2020/')
    if i == 'kyoto':
        t = re.sub(r'\s+', ' ', re.sub('<[^>]*>', ' ', open(D + 'jma_kyoto.html', encoding='utf8').read())); R = [t.split(f' {m}月 ')[1].split(' ')[:6] for m in range(1, 13)]
        return dict(hi=[float(r[4]) for r in R], lo=[float(r[5]) for r in R], rain=[float(r[2]) for r in R], days=None, period='1991-2020', wet=1, station='Kyoto', src='Japan Meteorological Agency', url='https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_ym.php?prec_no=61&block_no=47759')
    if i == 'edinburgh':
        t = re.sub(r'\s+', ' ', re.sub('<[^>]*>', ' ', open(D + 'metof.html', encoding='utf8').read())); t = t[t.index('1991-2020 1981-2010 1971-2000'):]
        R = [list(map(float, t.split(f' {m} ')[1].split(' ')[:6])) for m in 'January February March April May June July August September October November December'.split()]
        return dict(hi=[round(r[0], 1) for r in R], lo=[round(r[1], 1) for r in R], rain=[round(r[4], 1) for r in R], days=[round(r[5], 1) for r in R], period='1991-2020', wet=1, station='Royal Botanic Garden', src='Met Office', url='https://www.metoffice.gov.uk/research/climate/maps-and-data/location-specific-long-term-averages/gcvwr3zrw')
    if i == 'cancun':
        N = [list(map(float, l.split()[1:13])) for l in open(D + 'smn.txt', encoding='latin1') if l.startswith('NORMAL\t')]
        t = open(D + 'smn.txt', encoding='utf8').read(); g = lambda h: [float(x) for x in re.search(h + r'.*?\nNORMAL\s+([^\n]+)', t, re.S).group(1).split()[:12]]
        return dict(hi=g('TEMPERATURA MÁXIMA'), lo=g('TEMPERATURA MÍNIMA'), rain=g(r'\nPRECIPITACIÓN'), days=g('DÍAS CON LLUVIA'), period='1991-2020', wet=0.1, station='Cancún', src='SMN (Mexico)', url='https://smn.conagua.gob.mx/tools/RESOURCES/Normales_Climatologicas/Normales9120/qroo/nor9120_23155.txt')
    if i in ('santorini', 'mykonos'):
        M = collections.defaultdict(lambda: collections.defaultdict(list))
        for f in glob.glob(D + 'gsod/' + {'santorini': '16744399999', 'mykonos': '16726399999'}[i] + '_*.csv'):
            for r in csv.DictReader(open(f)):
                y, m, _ = r['DATE'].split('-')
                if float(r['MAX']) < 900 and float(r['MIN']) < 900: M[int(m)][y].append((float(r['MAX']), float(r['MIN'])))
        mean = lambda l: sum(l) / len(l)
        g = lambda k: f2c([mean([mean([x[k] for x in v]) for v in M[m].values() if len(v) >= 20]) for m in range(1, 13)])
        return dict(hi=g(0), lo=g(1), rain=None, days=None, period='1991-2020', wet=1, station=i.capitalize() + ' Airport', src='NOAA daily airport records, averaged by us', url='https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ncdc:C00516')
    n = {'bali': 649, 'athens': 177, 'hanoi': 308, 'ho-chi-minh-city': 309, 'rio-de-janeiro': 1080, **{k: int(r[1][4:]) for k, r in READY.items() if r[1].startswith('WMO:')}}[i]; c = json.load(open(f'{D}w{n}.json'))['city']['climate']; m = c['climateMonth']; g = lambda k: [float(x[k]) for x in m]
    return dict(hi=g('maxTemp'), lo=g('minTemp'), rain=g('rainfall'), days=g('raindays'), period=f"{c['datab']}-{c['datae']}", wet=float(c['raindef']) if c['raindef'] else None, station={'bali': 'Denpasar'}.get(i, dict((p[0], p[1]) for p in P)[i]), src='WMO World Weather Information Service', url=f'https://worldweather.wmo.int/en/city.html?cityId={n}')

# --- Costs: the most the US government pays its travelers for a hotel night, and for meals in a day.
FX = {'paris': 'FRANCE|PARIS', 'london': 'UNITED KINGDOM|LONDON', 'tokyo': 'JAPAN|TOKYO CITY', 'kyoto': 'JAPAN|KYOTO', 'rome': 'ITALY|ROME', 'florence': 'ITALY|FLORENCE', 'bangkok': 'THAILAND|BANGKOK', 'kuala-lumpur': 'MALAYSIA|KUALA LUMPUR', 'dubai': 'UNITED ARAB EMIRATES|DUBAI', 'abu-dhabi': 'UNITED ARAB EMIRATES|ABU DHABI', 'barcelona': 'SPAIN|BARCELONA', 'madrid': 'SPAIN|MADRID', 'bali': 'INDONESIA|BALI', 'phuket': 'THAILAND|PHUKET', 'istanbul': 'TURKEY|ISTANBUL', 'athens': 'GREECE|ATHENS', 'hong-kong': 'HONG KONG|HONG KONG', 'singapore': 'SINGAPORE|SINGAPORE', 'cancun': 'MEXICO|CANCUN', 'seoul': 'KOREA, SOUTH|SEOUL', 'osaka': 'JAPAN|OSAKA-KOBE', 'amsterdam': 'NETHERLANDS|AMSTERDAM', 'berlin': 'GERMANY|BERLIN', 'lisbon': 'PORTUGAL|LISBON', 'porto': 'PORTUGAL|OPORTO', 'venice': 'ITALY|VENICE', 'milan': 'ITALY|MILAN', 'prague': 'CZECHIA|PRAGUE', 'budapest': 'HUNGARY|BUDAPEST', 'hanoi': 'VIETNAM|HANOI', 'ho-chi-minh-city': 'VIETNAM|HO CHI MINH CITY', 'sydney': 'AUSTRALIA|SYDNEY', 'melbourne': 'AUSTRALIA|MELBOURNE', 'oahu': 'HAWAII|ISLE OF OAHU', 'maui': 'HAWAII|ISLE OF MAUI', 'marrakech': 'MOROCCO|MARRAKECH', 'cairo': 'EGYPT|CAIRO', 'dublin': 'IRELAND|DUBLIN', 'edinburgh': 'UNITED KINGDOM|EDINBURGH', 'rio-de-janeiro': 'BRAZIL|RIO DE JANEIRO', 'buenos-aires': 'ARGENTINA|BUENOS AIRES'}
US = {'new-york': 'New York City', 'chicago': 'Chicago', 'los-angeles': 'Los Angeles', 'las-vegas': 'Las Vegas', 'miami': 'Miami', 'orlando': 'Orlando'}
for i, r in READY.items():
    if r[3].startswith('US:'): US[i] = r[3][3:]
    else: FX[i] = r[3].replace(';', '|')
FOR = list(csv.reader(open(D + 'perdiem.csv', encoding='utf8', errors='ignore'))); DOM = [list(o.values()) for o in xlsx(D + 'gsa27.xlsx')]
mm = {m: f'{i:02d}' for i, m in enumerate('January February March April May June July August September October November December'.split(), 1)}
def cost(i):
    if i in FX:
        a, b = FX[i].split('|'); R = [r for r in FOR if r[0] == a and r[1] == b]; assert R, i
        iso = lambda d: f'{d[6:]}-{d[:2]}'
        meals = [int(r[5]) for r in R]
        return dict(seasons=[[r[2], r[3], int(r[4])] for r in R], meals=min(meals), mealsHigh=max(meals), since=iso(R[0][11]), src='US per diem rates, foreign areas and Hawaii', url='https://www.gsa.gov/travel/plan-book/per-diem-rates')
    if i in US:
        *state, city = US[i].split('/', 1) if US[i][2:3] == '/' else [US[i]]; R = [r for r in DOM if len(r) == 7 and r[1] == city and (not state or r[0] == state[0])]; assert R, i
        md = lambda s: f"{mm[s.split()[0]]}/{int(s.split()[1].strip(',')):02d}"
        return dict(seasons=[[md(r[3]), md(r[4]), int(r[5])] for r in R], meals=int(R[0][6]) - 5, mealsHigh=int(R[0][6]) - 5, since='2026-10', src='GSA per diem rates, fiscal year 2027', url='https://www.gsa.gov/travel/plan-book/per-diem-rates')
    return None

# --- Airports
EU = json.load(open(D + 'eu.json')); EX = EU['dimension']['rep_airp']['category']['index']
E2 = json.load(open(D + 'eu2.json')); EX2 = E2['dimension']['rep_airp']['category']['index']
eu = lambda k: EU['value'][str(EX[k] * 2 + 1)] if k in EX else E2['value'][str(EX2[k] * 2 + 1)]
FAA = {r[3]: int(r[8]) for r in (list(o.values()) for o in xlsx(D + 'faa.xlsx')) if len(r) > 9 and r[8].isdigit()}
AP = {r['iata_code']: r for r in csv.DictReader(open(D + 'airports.csv', encoding='utf8')) if r['iata_code']}
EUU = ('Eurostat', 'https://ec.europa.eu/eurostat/databrowser/view/avia_paoa/default/table'); FAU = ('FAA', 'https://www.faa.gov/airports/planning_capacity/passenger_allcargo_stats/passenger'); CAA = ('UK Civil Aviation Authority', 'https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/uk-airport-data-2025/annual-2025/')
NAMES = {'CDG': 'Paris Charles de Gaulle', 'LHR': 'London Heathrow', 'JFK': 'John F. Kennedy', 'ORD': "Chicago O'Hare", 'HND': 'Tokyo Haneda', 'KIX': 'Kansai', 'FCO': 'Rome Fiumicino', 'FLR': 'Florence Peretola', 'BKK': 'Suvarnabhumi', 'KUL': 'Kuala Lumpur', 'DXB': 'Dubai', 'AUH': 'Zayed', 'BCN': 'Barcelona El Prat', 'MAD': 'Madrid Barajas', 'DPS': 'I Gusti Ngurah Rai', 'HKT': 'Phuket', 'IST': 'Istanbul', 'ATH': 'Athens', 'HKG': 'Hong Kong', 'SIN': 'Singapore Changi', 'CUN': 'Cancún', 'PUJ': 'Punta Cana', 'ICN': 'Seoul Incheon', 'LAX': 'Los Angeles', 'LAS': 'Harry Reid', 'AMS': 'Amsterdam Schiphol', 'BER': 'Berlin Brandenburg', 'LIS': 'Lisbon', 'OPO': 'Porto', 'MIA': 'Miami', 'MCO': 'Orlando', 'VCE': 'Venice Marco Polo', 'MXP': 'Milan Malpensa', 'PRG': 'Prague', 'BUD': 'Budapest', 'HAN': 'Noi Bai', 'SGN': 'Tan Son Nhat', 'SYD': 'Sydney', 'MEL': 'Melbourne', 'JTR': 'Santorini', 'JMK': 'Mykonos', 'HNL': 'Honolulu', 'OGG': 'Kahului', 'RAK': 'Marrakech Menara', 'CAI': 'Cairo', 'DUB': 'Dublin', 'EDI': 'Edinburgh', 'GIG': 'Rio de Janeiro Galeão', 'EZE': 'Buenos Aires Ezeiza'}
AIR = {'paris': ('CDG', eu('FR_LFPG'), *EUU), 'rome': ('FCO', eu('IT_LIRF'), *EUU), 'florence': ('FLR', eu('IT_LIRQ'), *EUU), 'barcelona': ('BCN', eu('ES_LEBL'), *EUU), 'madrid': ('MAD', eu('ES_LEMD'), *EUU), 'athens': ('ATH', eu('EL_LGAV'), *EUU), 'amsterdam': ('AMS', eu('NL_EHAM'), *EUU), 'berlin': ('BER', eu('DE_EDDB'), *EUU), 'lisbon': ('LIS', eu('PT_LPPT'), *EUU), 'porto': ('OPO', eu('PT_LPPR'), *EUU), 'venice': ('VCE', eu('IT_LIPZ'), *EUU), 'milan': ('MXP', eu('IT_LIMC'), *EUU), 'prague': ('PRG', eu('CZ_LKPR'), *EUU), 'budapest': ('BUD', eu('HU_LHBP'), *EUU), 'santorini': ('JTR', eu('EL_LGSR'), *EUU), 'mykonos': ('JMK', eu('EL_LGMK'), *EUU), 'dublin': ('DUB', eu('IE_EIDW'), *EUU), 'istanbul': ('IST', eu('TR_LTFM'), *EUU),
  'london': ('LHR', 84462273, *CAA), 'edinburgh': ('EDI', 16969731, *CAA),
  **{i: (k, FAA[k], *FAU) for i, k in {'new-york': 'JFK', 'chicago': 'ORD', 'los-angeles': 'LAX', 'las-vegas': 'LAS', 'miami': 'MIA', 'orlando': 'MCO', 'oahu': 'HNL', 'maui': 'OGG'}.items()},
  'tokyo': ('HND', 91585061, 'Terminal operators, via Aviation Wire', 'https://www.aviationwire.jp/archives/339554'), 'osaka': ('KIX', 34100000, 'Road Genius', 'https://roadgenius.com/statistics/airports/japan/kansai-kix-airport/'), 'kyoto': ('KIX', 34100000, 'Road Genius', 'https://roadgenius.com/statistics/airports/japan/kansai-kix-airport/'),
  'bangkok': ('BKK', 62900000, 'Airports of Thailand', 'https://www.airportthai.co.th/wp-content/uploads/2026/06/ANNUAL-REPORT-2025.pdf'), 'phuket': ('HKT', 17500000, 'Airports of Thailand', 'https://www.airportthai.co.th/wp-content/uploads/2026/06/ANNUAL-REPORT-2025.pdf'),
  'kuala-lumpur': ('KUL', 63300000, 'Malaysia Airports', 'https://corporate.malaysiaairports.com.my/en/media-centre/news/1678'), 'dubai': ('DXB', 95200000, 'Dubai Media Office', 'https://mediaoffice.ae/en/news/2026/february/11-02/dxb-sets-new-global'), 'abu-dhabi': ('AUH', 32500000, 'Khaleej Times', 'https://www.khaleejtimes.com/business/aviation/abu-dhabi-airports-closes-2025-with-record-traffic'),
  'bali': ('DPS', 24125161, 'Airport manager, via Tirto', 'https://tirto.id/bandara-ngurah-rai-layani-241-juta-penumpang-sepanjang-2025-ho7o'), 'hong-kong': ('HKG', 61000000, 'Hong Kong International Airport', 'https://www.hongkongairport.com/en/media-centre/press-release/2026/pr_1849'), 'singapore': ('SIN', 69980000, 'Changi Airport Group, via The Online Citizen', 'https://theonlinecitizen.com/2026/01/22/changi-airport-handles-record-69-98-million-passengers-in-2025-china-remains-top-market'),
  'cancun': ('CUN', 29345538, 'ASUR', 'https://www.prnewswire.com/news-releases/asur-announces-total-passenger-traffic-for-december-2025-302654211.html'), 'punta-cana': ('PUJ', 11000000, 'Punta Cana International Airport', 'https://www.puntacanainternationalairport.com/en/about-us/news-projects/item/aeropuerto-de-punta-cana-marca-un-hito-historico-y-cierra-2025-con-record-consecutivo-de-vuelos-y-pasajeros'),
  'seoul': ('ICN', 74071475, 'Airport operator, via Moodie Davitt', 'https://moodiedavittreport.com/incheon-airport-posts-record-passenger-traffic-in-2025-amid-strong-demand-from-china-and-japan/'), 'hanoi': ('HAN', None, None, None), 'ho-chi-minh-city': ('SGN', 42400000, 'CafeF', 'https://cafef.vn/tan-son-nhat-lot-top-san-bay-hang-dau-chau-a-canh-tranh-voi-san-bay-changi-singapore-188260609230233788.chn'),
  'sydney': ('SYD', 42540000, 'Sydney Airport', 'https://www.sydneyairport.com.au/corporate/media/corporate-newsroom/sydney-airport-traffic-and-operational-performance-q4-2025'), 'melbourne': ('MEL', 36151615, 'Melbourne Airport', 'https://www.melbourneairport.com.au/corporate/hong-kong-airlines-set-to-land-as-the-international-market-takes-off'),
  'marrakech': ('RAK', 10197736, 'ONDA, via TelQuel', 'https://telquel.ma/instant-t/2026/02/02/aeroport-marrakech-menara-hausse-de-plus-de-10-du-trafic-international-des-passagers-en-2025_1973512/'), 'cairo': ('CAI', 30940000, 'Ministry of Civil Aviation, via Business Today Egypt', 'https://www.businesstodayegypt.com/amp/1/7014/Cairo-Airport-sees-6-8-growth-with-30-94M-passengers'),
  'rio-de-janeiro': ('GIG', 17500000, 'ANAC, via Times Brasil', 'https://timesbrasil.com.br/brasil/aeroporto-do-galeao-bate-recorde-e-movimenta-175-milhoes-de-passageiros-no-ultimo-ano/'), 'buenos-aires': ('EZE', None, None, None)}
WEB = {'cape-town': (11100000, 'Cape Town Air Access', 'https://wesgro.co.za/news/2026/cape-town-international-airport-soars-past-11-million-passengers-in-2025-as-cape-town-air-access-powers-growth'), 'chiang-mai': (9500000, 'Airports of Thailand', 'https://www.airportthai.co.th/wp-content/uploads/2026/06/ANNUAL-REPORT-2025.pdf'),
  'brisbane': (25000000, 'Brisbane Airport, via Moodie Davitt', 'https://moodiedavittreport.com/brisbane-airport-records-25-million-passengers-in-milestone-2025-centenary-year')}
for i, r in READY.items():
    k, _, e = r[4].partition(':'); NAMES[k] = r[5]
    AIR[i] = (k, eu(e), *EUU) if e else (k, FAA[k], *FAU) if i in US else (k, *WEB.get(i, (None, None, None)))
def air(i, la, lo):
    k, n, s, u = AIR[i]; a = AP[k]; y = float(a['latitude_deg']), float(a['longitude_deg'])
    return dict(code=k, name=NAMES[k], pax=n, kind='boardings' if s == 'FAA' else 'passengers', period='July 2024 to June 2025' if k == 'MEL' else '2025', src=s, url=u, km=round(km(la, lo, *y), 1), at=[round(y[0], 4), round(y[1], 4)])

# --- People: one UN method for the cities, a census for the islands the UN file has no city for.
UN = []; H = None
for o in xlsx(D + 'wupcity.xlsx', 2):
    if H is None:
        if 'PWCent_Latitude' in o.values(): H = {v: k for k, v in o.items()}
        continue
    if o.get(H['PWCent_Latitude']) and o.get(H['2025']): UN.append((float(o[H['PWCent_Latitude']]), float(o[H['PWCent_Longitude']]), o[H['City_Name']], float(o[H['2025']])))
UNN = {'tokyo': 'Tōkyō (Tokyo)', 'rome': 'Roma (Rome)', 'bangkok': 'Krung Thep Maha Nakhon (Bangkok)', 'abu-dhabi': 'Abū Ẓabī (Abu Dhabi)', 'bali': 'Denpasar', 'athens': 'Athína (Athens)', 'hong-kong': 'Tamar (Hong Kong)', 'lisbon': 'Lisboa (Lisbon)', 'prague': 'Praha (Prague)', 'hanoi': 'Hà Nội (Hanoi)', 'marrakech': 'Marrakesh', 'cairo': 'Al-Qahirah (Cairo)', 'new-york': 'New York City', 'cancun': 'Cancún'}
UNN.update({'vienna': 'Wien (Vienna)', 'copenhagen': 'København (Copenhagen)', 'brussels': 'Bruxelles (Brussels)', 'mexico-city': 'Ciudad de México (Mexico City)', 'reykjavik': 'Reykjavík', 'malaga': 'Málaga', 'washington-dc': 'Washington, D.C.', 'helsinki': 'Helsinki (Helsingfors)', 'warsaw': 'Warszawa (Warsaw)'})
WU = 'https://population.un.org/wup/downloads'
CENSUS = {'santorini': (15481, 'Municipality of Thira', 2021, 'Greek census (ELSTAT), via City Population', 'https://citypopulation.de/en/greece/mun/admin/'), 'mykonos': (10704, 'Whole island', 2021, 'Greek census (ELSTAT)', 'https://www.statistics.gr/documents/20181/18409455/population_NISIA_EN.pdf/e6736c1a-a139-d951-b684-0117fb6fc74d'), 'oahu': (1016508, 'Whole island', 2020, 'US Census, via State of Hawaii', 'https://files.hawaii.gov/dbedt/economic/databook/2020update/011021.pdf'), 'maui': (154100, 'Whole island', 2020, 'US Census, via State of Hawaii', 'https://files.hawaii.gov/dbedt/economic/databook/2020update/011021.pdf')}
def people(i, name, la, lo):
    if i in CENSUS: v, w, y, s, u = CENSUS[i]; return dict(v=v, what=w, year=y, src=s, url=u)
    if i in ('kyoto', 'punta-cana', 'nashville', 'charleston', 'siem-reap'): return None
    d, n, v = min((km(la, lo, x[0], x[1]), x[2], x[3]) for x in UN if x[2] == UNN.get(i, name)); assert d < 30, (i, d, n)
    return dict(v=round(v * 1000), what=({'bali': 'Denpasar urban area', 'phuket': 'Phuket urban area', 'hong-kong': 'Largest urban area'}).get(i, 'Urban area'), year=2025, src='United Nations, World Urbanization Prospects 2025', url=WU)

# --- World Heritage: a site counts when one of its parts is within 25 km of the center.
W = json.load(open(D + 'whcall.json'))
def heritage(la, lo):
    o = []
    for w in W:
        pts = []
        try: pts = [(float(c['latitude']), float(c['longitude'])) for c in json.loads(w['components_list'] or '[]') if c.get('latitude')]
        except Exception: pass
        g = (w.get('coordinates') or {}).get('geometry')
        if g: pts += [(c[1], c[0]) for c in (g['coordinates'] if g['type'] == 'MultiPoint' else [g['coordinates']])]
        if pts and (d := min(km(la, lo, *p) for p in pts)) <= 25: o.append((d, dict(id=int(w['id_no']), name=re.sub('<[^>]+>', '', w['name_en']).strip(), year=int(w['date_inscribed']))))
    return [x for _, x in sorted(o, key=lambda t: t[0])]

# --- Practical facts by country. Plugs and volts: Wikipedia, "Mains electricity by country", read on 2027-01-01.
# currency | code | language | time zone | plugs | volts | side of the road | word in the advisory list
C = dict((l.split('|')[0], l.split('|')[1:]) for l in '''France|Euro|EUR|French|Europe/Paris|C, E|230|right|France
United Kingdom|Pound sterling|GBP|English|Europe/London|G|230|left|United Kingdom
United States|US dollar|USD|English||A, B|120|right|
Japan|Yen|JPY|Japanese|Asia/Tokyo|A, B|100|left|Japan
Italy|Euro|EUR|Italian|Europe/Rome|C, F, L|230|right|Italy
Thailand|Baht|THB|Thai|Asia/Bangkok|A, B, C, O|230|left|Thailand
Malaysia|Ringgit|MYR|Malay|Asia/Kuala_Lumpur|G|230|left|Malaysia
United Arab Emirates|Dirham|AED|Arabic|Asia/Dubai|G|230|right|United Arab Emirates
Spain|Euro|EUR|Spanish|Europe/Madrid|C, F|230|right|Spain
Indonesia|Rupiah|IDR|Indonesian|Asia/Makassar|C, F|230|left|Indonesia
Turkey|Lira|TRY|Turkish|Europe/Istanbul|C, F|230|right|Turkey
Greece|Euro|EUR|Greek|Europe/Athens|C, F|230|right|Greece
Hong Kong|Hong Kong dollar|HKD|Chinese, English|Asia/Hong_Kong|G|220|left|Hong Kong
Singapore|Singapore dollar|SGD|English, Malay, Mandarin, Tamil|Asia/Singapore|G|230|left|Singapore
Mexico|Peso|MXN|Spanish|America/Cancun|A, B|127|right|Mexico
Dominican Republic|Peso|DOP|Spanish|America/Santo_Domingo|A, B, C|120|right|Dominican Republic
South Korea|Won|KRW|Korean|Asia/Seoul|C, F|220|right|South Korea
Netherlands|Euro|EUR|Dutch|Europe/Amsterdam|C, F|230|right|Netherlands
Germany|Euro|EUR|German|Europe/Berlin|C, F|230|right|Germany
Portugal|Euro|EUR|Portuguese|Europe/Lisbon|C, F|230|right|Portugal
Czechia|Koruna|CZK|Czech|Europe/Prague|C, E|230|right|Czechia
Hungary|Forint|HUF|Hungarian|Europe/Budapest|C, F|230|right|Hungary
Vietnam|Dong|VND|Vietnamese|Asia/Ho_Chi_Minh|A, B, C, F|220|right|Vietnam
Australia|Australian dollar|AUD|English||I|230|left|Australia
Morocco|Dirham|MAD|Arabic, Tamazight|Africa/Casablanca|C, E|220|right|Morocco
Egypt|Egyptian pound|EGP|Arabic|Africa/Cairo|C, F|220|right|Egypt
Ireland|Euro|EUR|English, Irish|Europe/Dublin|G|230|left|Ireland
Brazil|Real|BRL|Portuguese|America/Sao_Paulo|C, N|127|right|Brazil
Argentina|Peso|ARS|Spanish|America/Argentina/Buenos_Aires|C, I|220|right|Argentina
Austria|Euro|EUR|German|Europe/Vienna|C, F|230|right|Austria
Sweden|Krona|SEK|Swedish|Europe/Stockholm|C, F|230|right|Sweden
South Africa|Rand|ZAR|English, Afrikaans, Xhosa|Africa/Johannesburg|C, M, N|230|left|South Africa
Belgium|Euro|EUR|French, Dutch|Europe/Brussels|C, E|230|right|Belgium
Iceland|Krona|ISK|Icelandic|Atlantic/Reykjavik|C, F|230|right|Iceland
Denmark|Krone|DKK|Danish|Europe/Copenhagen|C, E, F, K|230|right|Denmark
Chile|Peso|CLP|Spanish|America/Santiago|C, F, L|220|right|Chile
Switzerland|Swiss franc|CHF|German|Europe/Zurich|C, J|230|right|Switzerland
China|Yuan|CNY|Mandarin|Asia/Shanghai|A, I|220|right|China
Poland|Zloty|PLN|Polish|Europe/Warsaw|C, E|230|right|Poland
Colombia|Peso|COP|Spanish|America/Bogota|A, B|120|right|Colombia
Norway|Krone|NOK|Norwegian|Europe/Oslo|C, F|230|right|Norway
Finland|Euro|EUR|Finnish, Swedish|Europe/Helsinki|C, F|230|right|Finland
Cambodia|Riel|KHR|Khmer|Asia/Phnom_Penh|A, C, G|230|right|Cambodia
Latvia|Euro|EUR|Latvian|Europe/Riga|C, F|230|right|Latvia
Estonia|Euro|EUR|Estonian|Europe/Tallinn|C, F|230|right|Estonia'''.split('\n'))
TONGUE = {'geneva': 'French'}
TZ = {'san-francisco': 'America/Los_Angeles', 'washington-dc': 'America/New_York', 'boston': 'America/New_York', 'new-orleans': 'America/Chicago', 'seattle': 'America/Los_Angeles', 'san-diego': 'America/Los_Angeles', 'philadelphia': 'America/New_York', 'nashville': 'America/Chicago', 'denver': 'America/Denver', 'austin': 'America/Chicago', 'charleston': 'America/New_York', 'phoenix': 'America/Phoenix', 'san-antonio': 'America/Chicago', 'atlanta': 'America/New_York', 'portland': 'America/Los_Angeles', 'mexico-city': 'America/Mexico_City', 'brisbane': 'Australia/Brisbane', 'perth': 'Australia/Perth', 'new-york': 'America/New_York', 'chicago': 'America/Chicago', 'los-angeles': 'America/Los_Angeles', 'las-vegas': 'America/Los_Angeles', 'miami': 'America/New_York', 'orlando': 'America/New_York', 'oahu': 'Pacific/Honolulu', 'maui': 'Pacific/Honolulu', 'sydney': 'Australia/Sydney', 'melbourne': 'Australia/Melbourne'}
ADV = json.load(open(D + 'adv.json'))
def advisory(w):
    if not w: return None
    a = [x for x in ADV if re.match(w + r'(?: Travel Advisory)?\s+- Level', x['Title'])]; assert len(a) == 1, (w, len(a))
    return dict(level=int(re.search(r'Level (\d)', a[0]['Title']).group(1)), text=a[0]['Title'].split(': ')[1].strip(), date=a[0]['Published'][:10], url=a[0]['Link'])

def sun(la, decl):  # NOAA's sunrise equation: hours between sunrise and sunset, with refraction
    r = math.radians; x = math.cos(r(90.833)) / (math.cos(r(la)) * math.cos(r(decl))) - math.tan(r(la)) * math.tan(r(decl)); return round(2 * math.degrees(math.acos(x)) / 15, 2)
out = []
for i, name, country, region, la, lo, words in P:
    la, lo = float(la), float(lo); cu, co, lang, tz, plug, volt, side, aw = C[country]
    out.append(dict(id=i, name=name, country=country, region=region, at=[la, lo], words=words, photo=f'/place/{i}.svg', climate=climate(i, la, lo), cost=cost(i), airport=air(i, la, lo), people=people(i, name, la, lo), heritage=heritage(la, lo), sun=dict(longest=sun(la, 23.44 if la > 0 else -23.44), shortest=sun(la, -23.44 if la > 0 else 23.44)), tz=TZ.get(i) or tz, currency=cu, code=co, language=TONGUE.get(i, lang), plugs=plug, volts=int(volt), side=side, advisory=advisory(aw)))
line = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
write = lambda f, l: open(f, 'w', encoding='utf8').write('[\n' + ',\n'.join(l) + '\n]\n')
there = [x['id'] for x in json.load(open(OUT, encoding='utf8'))]; new = {x['id']: x for x in out}
write(OUT, [line(new[i]) for i in there])
wait = [i for i in READY if i not in there]; write(OUT.replace('src/data/places.json', 'data/places-queue.json'), [line(dict(rival=READY[i][0], place=new[i])) for i in wait])
print(len(there), 'places,', len(wait), 'in the queue')
