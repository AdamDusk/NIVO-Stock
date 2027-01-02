// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* The trades Irbah knows, in English. Same shape as metiers.js (the French file), same keys, same rules:
   - resells: “Sold”, selling prices, markdowns, labels.   - cooks (“cuisine”): “Used”, food cost, no selling price per product.
   Section names are in English here, but they are stored under their French name (stocke / local): a shop opened in either language keeps its sections. */
const Metiers = (() => {
  const EPI = 'Groceries', FL = 'Fruit and veg', COUPE = 'Made in-house? You set the date.';
  const PRIMEUR = { Vegetables: FL, Fruit: FL };
  const EPICERIE = ['Drinks', 'Chilled', FL, EPI, 'Frozen', 'Household and care', 'Other'];
  const EPICERIE_RANGE = { Meat: 'Chilled', Sauces: EPI, Bread: EPI, ...PRIMEUR };

  const M = {
    epi: {
      ic: 'shop', lieu: 'Your shelves', vide: 'Your shelves are empty', vite: 'to sell soon', geste: 'promo', rac: ['scan', 'vente', 'perte', 'rachat'], qte: [6, 12, 24],
      jeter: 'Waste less', reste: 'Know what’s left on the shelves', debut: 'Shall we start with a product from your shelves?',
      nom: 'Convenience store', rayons: EPICERIE, range: EPICERIE_RANGE, frais: 'Chilled', mot: 'milks', ph: 'fresh milk 1 L',
      ex: [['Sliced ham x4', 'DLC', -1, 2, 2.1], ['Plain yoghurt x4', 'DLC', 0, 6, 1.35], ['Bagged salad', 'DLC', 1, 5, 1.1], ['Fresh milk 1 L', 'DLC', 2, 8, .95],
        ['Sliced white bread', 'DDM', 2, 4, 1.2], ['Double cream 300 ml', 'DLC', 3, 4, .98], ['Ready salted crisps 150 g', 'DDM', -2, 7, .99], ['Coca-Cola 1.5 L', 'DDM', 140, 2, 1.05]],
    },
    ff: {
      ic: 'burger', lieu: 'Your fridge', vide: 'Your fridge is empty', vite: 'to use soon', geste: 'combien', rac: ['vente', 'perte', 'reste', 'fiches'], qte: [1, 2, 4],
      jeter: 'Throw away less at closing', reste: 'Know what’s left in the fridge', debut: 'Shall we start with a tub from your fridge?',
      nom: 'Fast food', cuisine: 1, fiche: 'plat', cible: 35, frais: 'Meat', mot: 'patties', ph: 'garlic mayo (tub)', main: 'Prepared tub or opened product? You set the date.',
      rayons: ['Meat', 'Chilled', 'Vegetables', 'Sauces', 'Bread', 'Frozen', 'Drinks', 'Other'], range: { Fruit: 'Vegetables' },
      ex: [['Sliced tomatoes (tub)', 'DLC', -1, 1, 3.1], ['Garlic mayo (tub)', 'DLC', 0, 1, 4.2], ['Marinated chicken (tub)', 'DLC', 0, 2, 9.5], ['Shredded lettuce (tub)', 'DLC', 1, 2, 2.8],
        ['Beef patties, thawed', 'DLC', 1, 14, .9], ['Grated cheese (bag)', 'DLC', 3, 2, 6.4], ['Burger buns (bag)', 'DDM', 12, 1, 2.6]],
    },
    resto: {
      ic: 'toque', lieu: 'Your kitchen', vide: 'Nothing in the kitchen yet', vite: 'to cook', geste: 'plat', rac: ['fiches', 'vente', 'perte', 'commandes'], qte: [2, 5, 10],
      jeter: 'Waste less in the kitchen', reste: 'Know what’s left in the kitchen', debut: 'Shall we start with a product from your kitchen?',
      nom: 'Restaurant', cuisine: 1, fiche: 'plat', cible: 35, frais: 'Chilled', mot: 'steaks', ph: 'chicken fillets', main: COUPE,
      rayons: ['Meat', 'Fish', 'Chilled', FL, EPI, 'Bread', 'Frozen', 'Drinks', 'Other'], range: { Sauces: EPI, ...PRIMEUR },
      ex: [['Chicken fillets', 'DLC', -1, 4, 2.3], ['Whipping cream 1 L', 'DLC', 0, 3, 3.4], ['House tomato sauce (tub)', 'DLC', 0, 1, 4.5], ['Salmon fillets', 'DLC', 1, 6, 4.2],
        ['Beef patties', 'DLC', 1, 14, 1.3], ['Mozzarella', 'DLC', 3, 5, 1.1], ['Mustard 1 kg', 'DDM', -2, 1, 3.2], ['Basmati rice 5 kg', 'DDM', 160, 1, 11.5]],
    },
    boul: {
      ic: 'croissant', lieu: 'Your bakehouse', vide: 'Your bakehouse is empty', vite: 'to use soon', geste: 'invendus', rac: ['invendu', 'vente', 'perte', 'rachat'], qte: [1, 5, 10],
      jeter: 'Have less left unsold', reste: 'Know what’s left in the bakehouse', debut: 'Shall we start with a product from your bakehouse?',
      nom: 'Bakery', cuisine: 1, fiche: 'fab', frais: 'Chilled', mot: 'litres of milk', ph: 'unsalted butter 1 kg', main: COUPE, jour: 'offer',
      rayons: ['Dairy', 'Flour and dry goods', FL, 'Fillings', 'Bread and cakes', 'Frozen', 'Drinks', 'Other'],
      range: { Chilled: 'Dairy', [EPI]: 'Flour and dry goods', Bread: 'Bread and cakes', Cakes: 'Bread and cakes', Meat: 'Fillings', Cheese: 'Fillings', 'Cooked meats': 'Fillings', Fish: 'Fillings', Meals: 'Fillings', Sauces: 'Fillings', ...PRIMEUR },
      ex: [['Whipping cream 1 L', 'DLC', -1, 2, 3.4], ['Sliced ham (pack)', 'DLC', 0, 1, 7.9], ['Whole milk 1 L', 'DLC', 1, 8, 1], ['Eggs (tray of 30)', 'DDM', 2, 3, 5.6],
        ['Unsalted butter 1 kg', 'DDM', 3, 4, 8.9], ['Grated cheddar 1 kg', 'DLC', 3, 2, 7.2], ['Dark chocolate 1 kg', 'DDM', -2, 2, 12.5], ['Bread flour 16 kg', 'DDM', 120, 1, 15]],
    },
    cafe: {
      ic: 'tasse', lieu: 'Your counter', vide: 'Your counter is empty', vite: 'to serve soon', geste: 'offre', rac: ['scan', 'vente', 'perte', 'reste'], qte: [2, 6, 12],
      jeter: 'Waste less', reste: 'Know what’s left behind the counter', debut: 'Shall we start with a product from your counter?',
      nom: 'Café', cuisine: 1, fiche: 'plat', frais: 'Chilled', mot: 'milks', ph: 'whole milk 1 L', main: COUPE, jour: 'offer',
      rayons: ['Coffee and tea', 'Drinks', 'Chilled', 'Bread and cakes', FL, EPI, 'Frozen', 'Other'], range: { Cakes: 'Bread and cakes', Bread: 'Bread and cakes', Meat: 'Chilled', Sauces: EPI, ...PRIMEUR },
      ex: [['Whole milk 1 L', 'DLC', -1, 3, 1.05], ['Cheesecakes', 'DLC', 0, 5, 1.9], ['Smoked salmon 200 g', 'DLC', 1, 2, 5.4], ['Oat milk 1 L', 'DDM', 2, 6, 1.8],
        ['Whipping cream 1 L', 'DLC', 3, 2, 3.4], ['Caramel syrup', 'DDM', -2, 1, 6.5], ['Coffee beans 1 kg', 'DDM', 140, 1, 14]],
    },
    bouch: {
      ic: 'viande', voix: 1, lieu: 'Your counter', vide: 'Your counter is empty', vite: 'to sell soon', geste: 'decoupe', rac: ['fiches', 'vente', 'perte', 'commandes'], qte: [2, 5, 10],
      jeter: 'Lose less meat', reste: 'Know what’s left on the counter', debut: 'Shall we start with a product from your counter?',
      nom: 'Butcher', fiche: 'dec', frais: 'Meat', mot: 'chickens', ph: 'pork sausages (pack)', compte: 'pieces, packs', main: 'Cut or made in-house? You set the date.',
      rayons: ['Beef and veal', 'Lamb', 'Poultry', 'Pork', 'Prepared', 'Cooked meats', 'Chilled', EPI, 'Drinks', 'Frozen', 'Other'], range: { Sauces: EPI, Bread: EPI },
      ex: [['Pork sausages (pack)', 'DLC', -1, 3, 4.2], ['Free-range chicken', 'DLC', 0, 4, 6.8], ['Beef skewers', 'DLC', 0, 6, 2.9], ['Ribeye steaks', 'DLC', 1, 5, 6.5],
        ['Leg of lamb', 'DLC', 2, 2, 21], ['Sliced ham (pack)', 'DLC', 3, 4, 2.2], ['BBQ seasoning', 'DDM', -3, 3, 1.9], ['Mustard 200 g', 'DDM', 180, 2, 1.1]],
    },
    prim: {
      ic: 'carotte', voix: 1, lieu: 'Your display', vide: 'Your display is empty', vite: 'to sell soon', geste: 'tri', rac: ['arrivage', 'vente', 'perte', 'reste'], qte: [1, 5, 10],
      jeter: 'Lose less fruit and veg', reste: 'Know what’s left on display', debut: 'Shall we start with today’s delivery?',
      nom: 'Greengrocer', frais: FL, mot: 'melons', ph: 'strawberries (punnet)', compte: 'crates, punnets, pieces', main: 'No packaging? Pick the date yourself. After that day, I’ll tell you to check the product.', vrac: 1,
      rayons: ['Fruit', 'Vegetables', 'Nuts and dried fruit', 'Chilled', EPI, 'Drinks', 'Other'], range: { Meat: 'Chilled', Sauces: EPI, Bread: EPI },
      ex: [['Mushrooms (punnet)', 'DDM', -1, 4, 1.2], ['Strawberries (punnet)', 'DDM', 0, 8, 1.6], ['Fresh orange juice 1 L', 'DLC', 0, 3, 2.4], ['Lettuces', 'DDM', 1, 9, .7],
        ['Bananas (crate)', 'DDM', 2, 2, 17], ['Tomatoes (crate)', 'DDM', 3, 3, 9.5], ['Fresh vegetable soup 1 L', 'DLC', -1, 2, 2.6], ['Walnuts (bag)', 'DDM', 90, 2, 3.2]],
    },
    from: {
      ic: 'fromage', voix: 1, lieu: 'Your cheeses', vide: 'No cheese yet', vite: 'to sell soon', geste: 'plateau', rac: ['fiches', 'vente', 'perte', 'rachat'], qte: [1, 3, 6],
      jeter: 'Lose less cheese', reste: 'Know which cheeses are left', debut: 'Shall we start with one of your cheeses?',
      nom: 'Cheese shop', fiche: 'dec', frais: 'Cheese', mot: 'camemberts', ph: 'farmhouse cheddar', compte: 'pieces, wheels', main: 'Cut in-house? You set the date.',
      rayons: ['Cheese', 'Dairy', 'Cooked meats', EPI, 'Bread', 'Drinks', 'Other'], range: { Chilled: 'Dairy', Meals: 'Other', Fish: 'Other', Sauces: EPI },
      ex: [['Cottage cheese', 'DLC', -1, 3, 1.3], ['Farmhouse yoghurt x4', 'DLC', 0, 5, 1.9], ['Camembert', 'DLC', 1, 6, 2.6], ['Fresh goat’s cheese', 'DLC', 1, 4, 1.8],
        ['Butter 250 g', 'DDM', 2, 6, 2.3], ['Clotted cream 250 g', 'DLC', 3, 3, 1.9], ['Fig chutney', 'DDM', -2, 4, 2.4], ['Cheddar (quarter wheel)', 'DDM', 40, 1, 118]],
    },
    trai: {
      ic: 'marmite', voix: 1, lieu: 'Your kitchen', vide: 'Your kitchen is empty', vite: 'to sell soon', geste: 'matin', rac: ['prepare', 'vente', 'perte', 'fiches'], qte: [2, 5, 10],
      jeter: 'Throw away fewer dishes', reste: 'Know what’s left in the kitchen', debut: 'Shall we start with a dish you made?',
      nom: 'Deli and catering', cuisine: 1, fiche: 'plat', frais: 'Chilled', mot: 'quiches', ph: 'quiche lorraine', main: COUPE,
      rayons: ['Ready meals', 'Meat', 'Fish', 'Chilled', FL, EPI, 'Bread', 'Frozen', 'Drinks', 'Other'], range: { Meals: 'Ready meals', Sauces: EPI, ...PRIMEUR },
      ex: [['Couscous salad (tub)', 'DLC', -1, 1, 5.2], ['Quiche lorraine', 'DLC', 0, 4, 3.1], ['Smoked salmon 200 g', 'DLC', 0, 3, 5.4], ['Roast beef', 'DLC', 1, 2, 14.5],
        ['Whipping cream 1 L', 'DLC', 2, 4, 3.4], ['Sliced ham (pack)', 'DLC', 3, 2, 7.9], ['Mustard 1 kg', 'DDM', -2, 1, 3.2], ['Basmati rice 5 kg', 'DDM', 160, 1, 11.5]],
    },
    aut: {
      ic: 'boites', lieu: 'Your stock', vide: 'Your stock is empty', vite: 'to sell soon', geste: 'compter', rac: ['scan', 'vente', 'perte', 'inventaire'], qte: [6, 12, 24],
      jeter: 'Waste less', reste: 'Know what I have left', debut: 'Shall we start with one of your products?',
      nom: 'Other shop', rayons: EPICERIE, range: EPICERIE_RANGE, frais: 'Chilled', mot: 'items', ph: 'fresh milk 1 L', main: 'No packaging? You set the date.',
      ex: [['Plain yoghurt x4', 'DLC', -1, 2, 1.35], ['Bagged salad', 'DLC', 0, 5, 1.1], ['Fresh milk 1 L', 'DLC', 1, 8, .95], ['Orange juice 1 L', 'DDM', 3, 6, 1.7],
        ['Butter biscuits', 'DDM', -2, 4, 1.4], ['Coca-Cola 1.5 L', 'DDM', 140, 2, 1.05]],
    },
  };

  /* Stored names: the online database and the French app know sections by their French name. */
  const FR = { Drinks: 'Boissons', Chilled: 'Frais', [FL]: 'Fruits et légumes', [EPI]: 'Épicerie', Frozen: 'Surgelés', 'Household and care': 'Hygiène et maison', Other: 'Autre', Meat: 'Viandes', Vegetables: 'Légumes', Fruit: 'Fruits', Sauces: 'Sauces', Bread: 'Pain', Fish: 'Poissons',
    Dairy: 'Crèmerie', 'Flour and dry goods': 'Farine et épicerie', Fillings: 'Garnitures', 'Bread and cakes': 'Pain et gâteaux', 'Coffee and tea': 'Café et thé', 'Beef and veal': 'Bœuf et veau', Lamb: 'Agneau', Poultry: 'Volaille', Pork: 'Porc', Prepared: 'Préparations', 'Cooked meats': 'Charcuterie', 'Nuts and dried fruit': 'Fruits secs', Cheese: 'Fromages', 'Ready meals': 'Plats préparés' };
  const EN = Object.fromEntries(Object.entries(FR).map(([e, f]) => [f, e]));
  const stocke = r => FR[r] || r, local = r => EN[r] || r;

  /* Finer kinds, for the trades that need them. The first row that matches wins: “beef burger” is a preparation. */
  const mots = L => new RegExp('\\b(?:' + L.map(x => '(' + x[1].replace(/\s*\n\s*/g, '|') + ')').join('|') + ')\\b');
  const FIN = {
    Meat: [
      ['Prepared', 'sausages?|bangers?|burgers?|patty|patties|meatballs?|skewers?|kebabs?|koftas?|kofte|nuggets?|goujons?|tenders|marinated|stuffed|breaded|minced?|ground|sausagemeat|merguez|chipolatas?|haggis|black puddings?|boudins?|saucisses?|brochettes?'],
      ['Lamb', 'lamb|mutton|hogget|gigot|agneau'],
      ['Poultry', 'chickens?|poussins?|turkeys?|ducks?|goose|geese|quails?|guinea fowl|poultry|wings?|drumsticks?|thighs?|rabbits?|poulets?'],
      ['Pork', 'pork|gammon|spare ribs?|crackling|porc'],
      ['Beef and veal', 'beef|veal|steaks?|rib ?eyes?|sirloins?|rumps?|filet mignon|brisket|topside|silverside|oxtail|t bones?|short ribs?|entrecotes?|tripe|ribs?|joints?|bones?|boeufs?|veau'],
    ],
    Chilled: [
      ['Meals', 'pizzas?|quiches?|sandwich\\w*|wraps?|pies?|past(?:y|ies)|sausage rolls?|scotch eggs?|crepes?|pancakes?|sushi|spring rolls?|samosas?|gratins?|lasagn[ae]s?|moussaka|paella|salads?|coleslaw|slaw|hummus|houmous|guacamole|tzatziki|falafels?|soups?|gnocchi|ravioli|tortellini|curry|curries|casseroles?|stews?|ready meals?|tabbouleh'],
      ['Cheese', '(?!cottage cheese)cheeses?|brie|camemberts?|comte|emmental\\w*|mozza\\w*|cheddars?|raclettes?|roquefort|stilton|feta|ricotta|parmesan\\w*|parmigiano|goudas?|edam|red leicester|double gloucester|wensleydale|cheshire|caerphilly|monterey jack|swiss|provolone|manchego|halloumi|paneer|gruyere|gorgonzola|mascarpone|burrata|babybel|philadelphia|dairylea|boursin|cantal|reblochon|munster|morbier'],
      ['Cooked meats', 'ham|bacon|lardons?|pancetta|chorizo|salamis?|pepperoni|prosciutto|serrano|mortadella|pastrami|salt beef|pates?|terrines?|rillettes?|cooked meats?|deli meats?|turkey slices?|corned beef|saucisson'],
      ['Fish', 'salmon|trout|prawns?|shrimps?|fish|cod|haddock|mackerel|mussels|squid|calamari|crab|lobster|oysters?|scallops?|sea bass|sea bream|sole|plaice|halibut|tuna|sardines?|seafood|surimi|crabsticks?'],
      ['Chilled', 'milks?|yogh?urts?|butters?|creams?|eggs?|cottage cheese|skyr|kefir|custards?|desserts?|puddings?|trifles?|mousses?'],
    ],
    [EPI]: [
      ['Cakes', 'cakes?|cupcakes?|cookies?|muffins?|brownies?|flapjacks?|tarts?|doughnuts?|donuts?|scones?|madeleines?|macarons?|waffles?|pastr(?:y|ies)|baklavas?|eclairs?|cinnamon rolls?|shortbreads?'],
      ['Nuts and dried fruit', 'nuts?|walnuts?|hazelnuts?|almonds?|peanuts?|pistachios?|cashews?|pecans?|raisins?|sultanas?|currants|dried \\w+|prunes?|cranberr\\w*|trail mix|(?:sunflower|pumpkin) seeds?'],
    ],
    Drinks: [['Coffee and tea', 'coffees?|teas?|teabags?|matcha|infusions?|rooibos|espresso|cappuccino|nescafe|nespresso|decaf|coffee (?:pods?|capsules?|beans?)|chai']],
  };
  const FINS = Object.fromEntries(Object.entries(FIN).map(([k, L]) => [k, mots(L)]));
  const VIANDES = FIN.Meat.map(x => [x[0], mots([x])]);
  const GLACE = /\b(?:iced?|frappe)\b/;
  const fin = (genre, texte) => {
    if (genre === 'Meat' || !genre) return VIANDES.find(x => x[1].test(texte))?.[0] || '';
    if (!FINS[genre] || genre === 'Drinks' && GLACE.test(texte)) return '';
    const m = FINS[genre].exec(texte);
    return m ? FIN[genre][m.findIndex((x, i) => i && x != null) - 1][0] : '';
  };
  const rayon = (type, genre, texte) => {
    const { rayons, range } = de(type), va = g => !g ? '' : rayons.includes(g) ? g : range[g] || '', f = fin(genre, texte);
    return va(f) || va(genre || (f && !ancien(type) ? 'Meat' : '')) || 'Other';
  };

  /* What an English product name is. In English the last word says it: “strawberry jam” is a jam, “cheese crackers” are crackers.
     Rows are read from top to bottom when two of them start on the same word. Returns '' if nothing is known: the French lists take over. */
  const LISTES = [
    ['Household and care', `washing up liquid|dishwasher \\w+|toilet (?:rolls?|paper|tissues?|cleaner)|kitchen (?:rolls?|towels?|foil)|paper (?:towels?|plates?|cups?|bags?|napkins?)|bin (?:bags?|liners?)|cling ?film|tin ?foil|baking paper|shower gel|hand (?:wash|soap|cream|sanitiser|sanitizer)|body (?:wash|lotion)|bubble bath|shaving (?:foam|gel)|sun ?cream|sunscreen|cotton (?:wool|buds)
      soaps?|shampoo|conditioner|toothpaste|toothbrush\\w*|mouthwash|deodorant|detergent|laundry \\w+|washing powder|fabric softener|bleach|disinfectant|cleaner|sponges?|tissues?|wipes|napp(?:y|ies)|diapers?|tampons?|sanitary \\w+|razors?|batter(?:y|ies)|light ?bulbs?|candles?|matches|lighters?|plasters|gloves|napkins?|serviettes?|straws|foil|charcoal|takeaway boxes|pizza boxes|containers?|air freshener|insect \\w+`],
    ['Other', `(?:cat|dog|bird|pet) (?:food|treats?|litter|biscuits?)|bird ?seed|kibble`],
    ['Frozen', `frozen(?: \\w+)*|ice creams?|ice lollies|ice lolly|ice cubes?|popsicles?|sorbets?|gelato|oven chips|french fries|fries|onion rings|hash browns|tater tots|fish fingers|fish sticks`],
    ['Drinks', `coconut water|ginger (?:beer|ale)|root beer|cream soda|tonic water|energy drinks?|iced (?:tea|coffee)|hot chocolate|milk ?shakes?|(?:\\w+ )?juices?|water|colas?|coke|sodas?|lemonade|squash|cordials?|smoothies?|beers?|lagers?|ales?|stouts?|ciders?|wines?|prosecco|champagne|gin|vodka|whisk(?:y|ey)|rum|teas?|teabags?|coffees?|espresso|kombucha|drinks?|lucozade|ribena|irn bru|vimto|red bull|gatorade|mountain dew|dr pepper`],
    [EPI, `peanut butter|almond butter|cocoa butter|coconut (?:milk|cream|oil)|condensed milk|evaporated milk|powdered milk|milk powder|baby milk|infant formula|cream crackers|ice cream cones|baked beans|kidney beans|black beans|corned beef|(?:beef|chicken|vegetable) stock|stock cubes?|gravy(?: granules)?|baking (?:powder|soda)|golden syrup|maple syrup|corn syrup|soup mix|(?:tinned|canned|dried|pickled) \\w+|bread ?crumbs?|bread ?sticks?|egg noodles|dark chocolate|milk chocolate|white chocolate|chocolate (?:bars?|chips?|spread)
      jams?|marmalade|honey|syrups?|spreads?|chocolates?|sweets|cand(?:y|ies)|chewing gum|gum|lollipops?|biscuits?|cookies?|cakes?|cupcakes?|muffins?|brownies?|flapjacks?|scones?|doughnuts?|donuts?|shortbreads?|tarts?|waffles?|pastr(?:y|ies)|cereals?|cornflakes|corn flakes|granola|muesli|oats?|porridge|oatmeal|bars?|crackers?|crisps?|tortilla chips|potato chips|nachos|popcorn|pretzels?|rice cakes?
      pasta|spaghetti|macaroni|penne|noodles?|ramen|rice|couscous|quinoa|lentils?|chickpeas?|flour|sugar|sweeteners?|salt|vinegar|(?:\\w+ )?oils?|spices?|herbs?|seasonings?|paprika|cumin|cinnamon|curry powder|yeast|custard powder|stock|nuts?|walnuts?|hazelnuts?|almonds?|peanuts?|pistachios?|cashews?|pecans?|raisins?|sultanas?|prunes?|seeds?|beans?|pickles?|gherkins?|olives?|capers?|chutneys?|tuna|sardines?|anchovies|jerky`],
    ['Sauces', `sauces?|ketchup|mayo\\w*|mustards?|relish|dressings?|vinaigrette|salsa|pesto|gravy boat|sriracha|aioli|tomato (?:puree|paste)|passata|chopped tomatoes|marinades?|dips?`],
    ['Chilled', `(?:pork|steak|chicken|meat|cottage|shepherds?|fish) pies?|sausage rolls?|scotch eggs?|cottage cheese|cream cheese|(?:pizza|pastry|cookie) dough|(?:puff|shortcrust|filo) pastry|(?:rice|yorkshire) puddings?|smoked (?:salmon|trout|mackerel)|(?:oat|soy|almond|rice) (?:milk|drink)|milks?|yogh?urts?|creams?|creme fraiche|butters?|margarine|eggs?|cheeses?|cheddars?|mozzarella|parmesan|feta|halloumi|brie|stilton|paneer|ricotta|mascarpone|skyr|kefir|custards?|puddings?|trifles?|cheesecakes?|mousses?|desserts?
      ham|bacon|salami|pepperoni|chorizo|prosciutto|pancetta|pastrami|pate|cooked meats?|deli meats?|salmon|trout|cod|haddock|tuna steaks?|prawns?|shrimps?|mussels|crab|lobster|squid|fish(?! and)|seafood|tofu|hummus|houmous|guacamole|coleslaw|slaw|salads?|soups?|pizzas?|quiches?|sandwich\\w*|sushi|falafels?|ready meals?|lasagn[ae]|dough`],
    ['Meat', `beef|veal|pork|lamb|mutton|chickens?|turkeys?|ducks?|steaks?|minced?|burgers?|patty|patties|sausages?|bangers?|meatballs?|kebabs?|koftas?|gammon|brisket|ribs?|wings|drumsticks?|thighs?|fillets?|chops?|cutlets?|joints?|nuggets?|goujons?|meats?|skewers?`],
    ['Bread', `breads?|loaf|loaves|buns?|baps?|rolls?|bagels?|baguettes?|tortillas?|wraps?|pittas?|pitas?|naans?|chapatis?|croissants?|brioche|crumpets?|english muffins?|teacakes?|toasties?|sourdough|focaccia|ciabatta`],
    ['Vegetables', `potato(?:es)?|onions?|shallots?|garlic|carrots?|lettuces?|spinach|rocket|arugula|kale|cabbages?|cauliflowers?|broccoli|cucumbers?|(?:bell |red |green )?peppers?|chill?i(?:e?s)?|aubergines?|eggplants?|courgettes?|zucchinis?|avocados?|mushrooms?|leeks?|celery|radish\\w*|beetroots?|turnips?|swedes?|parsnips?|pumpkins?|asparagus|peas|green beans|sweet ?corn|sweet potato(?:es)?|ginger|parsley|coriander|cilantro|basil|mint|vegetables?|veg|tomato(?:es)?|spring onions?|okra|yams?|plantains?`],
    ['Fruit', `apples?|bananas?|oranges?|lemons?|limes?|strawberr\\w*|raspberr\\w*|blueberr\\w*|blackberr\\w*|grapes?|pears?|peach(?:es)?|nectarines?|apricots?|plums?|cherr(?:y|ies)|melons?|water ?melons?|pineapples?|mango(?:e?s)?|kiwis?|satsumas?|mandarins?|tangerines?|clementines?|grapefruits?|pomegranates?|papayas?|figs?|dates|rhubarb|coconuts?|fruits?`],
  ];
  const LISTE = LISTES.map(([n, m]) => [n, m.replace(/\s*\n\s*/g, '|')]), TOUT = new RegExp('\\b(?:' + LISTE.map(x => '(' + x[1] + ')').join('|') + ')\\b', 'g');
  const genre = (t, court = true) => { // “leg of lamb”: first without what follows “of”, then the whole name
    const c = ' ' + (court ? t.replace(/ (?:in|with|of|no|low|reduced|free from) .*$/, '') : t).replace(/\b\w+ free\b/g, ' ').replace(/ (?:x ?)?\d+ ?(?:g|kg|ml|cl|l|oz|lb|pints?|pack|pk|x|s)?(?= |$)/g, ' ') + ' '; let m, r = '';
    TOUT.lastIndex = 0; while ((m = TOUT.exec(c))) r = LISTE[m.findIndex((x, i) => i && x != null) - 1][0];
    return r || (court ? genre(t, false) : '');
  };

  const est = t => Object.hasOwn(M, t);
  const de = t => est(t) ? M[t] : M.epi;
  const cuisine = t => !!de(t).cuisine;
  const ancien = t => t === 'epi' || t === 'ff';
  const proche = t => ancien(t) ? t : cuisine(t) ? 'ff' : 'epi';
  const noms = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.nom]));

  return { de, est, cuisine, ancien, proche, noms, rayon, fin, genre, stocke, local };
})();
if (typeof module != 'undefined') module.exports = Metiers;
