// The people of the made lands: what they are called and what they do. One table for each of the six peoples
// (PEOPLES in land/names.js, by their key). First names go by man and woman, because a body has to fit the
// name; HOUSES are the names of families. The people of the six hand-made towns have names of their own, and
// none of those stands here.
const words = (text) => text.split(' ');

export const NAMES = {
  dale: {
    women: words('Hanne Bettony Corrie Nan Tibby Maudlin Clemency Roz Sukey Dorcas Philippa Annis Joan Marjory ' +
      'Prue Lettice Emmot Hester Mabyn Peg Winnow Thea Avice Ruth Constance Dilly Rosamund Goody'),
    men: words('Aldous Garrod Dunstan Wat Hodge Piers Amos Barnaby Ned Rafe Silas Jem Corin Humphrey Lubbock ' +
      'Gil Martin Eustace Tam Peter Ansel Oswin Nat Col Rob Everard Jasper Toby'),
  },
  mill: {
    women: words('Dell Agnes Bridie Kettie Ottoline Harriet Sabine Marta Lieve Jacoba Trude Winifred Gerda ' +
      'Petronel Alida Berthe Femke Hedy Isa Lina Mieke Nel Rika Saskia Tilda Wilma Cornelia Dorte'),
    men: words('Osk Bastian Caspar Diederik Emmer Florian Gerrit Hendry Joost Klaas Lambert Maarten Niels ' +
      'Otto Pieter Quentin Ruben Steven Theo Valentin Willem Abel Bertram Cornel Evert Frans Gus Jasper'),
  },
  reed: {
    women: words('Una Sheil Maeve Niamh Orla Brona Dervla Finola Grania Ina Keelin Lasair Morna Nuala Oonagh ' +
      'Roisin Sorcha Tara Aine Blinne Ciara Deirdre Etain Muirne Saoirse Sive Tully Wenna'),
    men: words('Colm Eamon Fergal Bran Cormac Declan Donal Fintan Garvan Iarla Keir Lorcan Malachy Niall ' +
      'Oran Padraig Ronan Senan Tadhg Ultan Aidan Brendan Conall Dermot Evin Kellan Murrough Rory'),
  },
  forge: {
    women: words('Brenna Hild Ada Gudrun Morag Senga Ailsa Beitris Catriona Effie Flora Greer Iona Jessamy ' +
      'Kirsty Lorna Mairi Netta Peigi Rhona Shona Una Vaila Wilmot Dolina Elspet Marsali Oighrig'),
    men: words('Angus Duncan Fergus Hamish Ivor Lachlan Murdo Ruari Struan Torquil Alasdair Balgair Calum ' +
      'Dugald Ewan Farquhar Gregor Iain Kenneth Magnus Neacal Ranald Sorley Tormod Uilleam Colin Gavin Keith'),
  },
  star: {
    women: words('Ysolde Perpetua Aurea Beatrix Cassia Damaris Emerence Faustina Honora Ianthe Leocadia ' +
      'Marcella Octavia Paulina Quilla Rosalba Seraphine Theodora Valeria Zenobia Amarante Celia Drusa ' +
      'Eulalie Fidelia Hilaria Livia Orsola'),
    men: words('Ambrose Benedict Cyprian Dorian Erasmus Fabian Hilary Ignace Justin Leander Marius Nestor ' +
      'Octavian Paulin Quirin Remy Septimus Tiberio Urban Valerian Zeno Anselm Balthasar Clement Emeric ' +
      'Florent Gaspard Lucius'),
  },
  hall: {
    women: words('Astrid Dagny Frida Gerd Halla Inga Jorunn Kari Liv Magnhild Oddny Ragna Signy Thora Unn ' +
      'Vigdis Yrsa Aud Bergljot Embla Gro Hervor Idunn Jofrid Ketilrid Ronja Solveig Torhild'),
    men: words('Arne Birger Eskil Finn Gunnar Haakon Ivar Jorgen Knut Leif Mikkel Njal Orm Rolf Sindre ' +
      'Torstein Vidar Asmund Bersi Dag Einar Frode Grim Hallvard Kolbein Oddvar Sverre Trygve'),
  },
};
export const HOUSES = {
  dale: words('Pruett Hale Tamsin Penn Orrin Tarrant Peel Fairday Wickett Barley Thorne Appleyard Dunch Larkin ' +
    'Mossop Hathersedge Copse Swallow Quickly Oakes Fennimore Garland Underhay Pettigrew'),
  mill: words('Barrow Ambler Finch Cooperson Quernby Sluis Tenter Weaver Vannes Haring Molenaar Stap Kade ' +
    'Dekker Brandt Winkel Vos Zeeman Hoek Lind Bakker Roos Smeed Tolman'),
  reed: words('Strake Ane Marsh Heron Punter Wherry Eelis Sallow Quay Drake Ferrow Netterby Mudd Tidewell ' +
    'Rushe Swann Garvey Loughlin Teague Brackish Coote Shaw Creel Osier'),
  forge: words('Renn Harrow Slagg Burnish Tongue Hammond Flint Anvers Coll Brand Stithy Ironside Kerr Muir ' +
    'Bellow Rusk Sledger Cairns Hearth Tiller Ore Garnock Smelt Steele'),
  star: words('Vane Wray Marsh Lampwright Vesperin Halloran Quist Merrow Celeste Umberly Candlish Orme Pell ' +
    'Aurel Noctley Selwyn Tallow Wick Argent Dusk Hallow Lumley Star Vigil'),
  hall: words('Skarde Torvson Haldane Rimer Bjelland Frostad Ulvang Hauge Strand Fjell Nordby Eide Lund Berg ' +
    'Solheim Vik Ravn Skog Stene Holm Dahl Moen Aas Brekke'),
};

// What somebody without a counter does all day, as [for a man, for a woman, the kinds of land where one meets
// it (none: anywhere)]. Every calling has time to talk.
export const CALLINGS = [
  ['Miller', 'Miller', 'hearthvale amberwood tawnyreach oldwood'],
  ['Beekeeper', 'Beekeeper', 'hearthvale larkmoor blossom oldwood amberwood'],
  ['Ferryman', 'Ferrywoman', 'mistfen gullmark'],
  ['Shepherd', 'Shepherdess', 'hearthvale larkmoor cloudsteps wolfpine tawnyreach'],
  ['Bell ringer', 'Bell ringer', ''],
  ['Baker', 'Baker', ''],
  ['Lamplighter', 'Lamplighter', 'violet cloudsteps frost mistfen oldwood'],
  ['Storekeeper', 'Storekeeper', ''],
  ['Forester', 'Forester', 'oldwood amberwood wolfpine blossom'],
  ['Net mender', 'Net mender', 'mistfen gullmark'],
  ['Well keeper', 'Well keeper', 'painted tawnyreach ash hearthvale'],
  ['Potter', 'Potter', 'painted ash blossom'],
  ['Weaver', 'Weaver', 'larkmoor cloudsteps blossom violet'],
  ['Gravedigger', 'Gravedigger', 'larkmoor violet frost mistfen'],
  ['Schoolmaster', 'Schoolmistress', ''],
  ['Carter', 'Carter', ''],
  ['Charcoal burner', 'Charcoal burner', 'wolfpine ash oldwood'],
  ['Drover', 'Drover', 'tawnyreach larkmoor painted'],
  ['Stonecutter', 'Stonecutter', 'painted cloudsteps ash frost'],
  ['Trapper', 'Trapper', 'frost wolfpine'],
  ['Healer', 'Healer', ''],
  ['Reeve', 'Reeve', ''],
  ['Tea grower', 'Tea grower', 'blossom cloudsteps'],
  ['Glassblower', 'Glassblower', 'violet ash gullmark'],
  ['Cobbler', 'Midwife', ''],
  ['Watchman', 'Watchwoman', ''],
].map(([man, woman, lands]) => ({ man, woman, lands: lands ? lands.split(' ') : [] }));
