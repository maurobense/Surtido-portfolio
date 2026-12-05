const q = (name, quantity) => ({ name, quantity });
const recipe = (name, emoji, servings, prepType, tags, estimatedMinutes, ingredients, instructions) => ({
  name,
  emoji,
  servings,
  prepType,
  tags,
  estimatedMinutes,
  ingredients,
  instructions,
});

export const recipesA = [
  recipe("Avena nocturna con banana", "🥣", 1, "DAILY_FRESH", ["desayuno", "rápida", "vegetariana"], 5, [
    q("Avena", 0.08), q("Leche", 0.2), q("Yogur natural", 0.5), q("Banana", 0.12), q("Semillas de chía", 0.015),
  ], "Mezclar todo salvo la banana y dejar en frío toda la noche. Servir con la banana cortada."),
  recipe("Porridge de manzana y canela", "🍎", 2, "DAILY_FRESH", ["desayuno", "económica", "vegetariana"], 15, [
    q("Avena", 0.14), q("Leche", 0.45), q("Manzana", 0.25), q("Canela", 0.03), q("Miel", 0.08),
  ], "Cocinar la avena con leche hasta que espese. Agregar manzana en cubos, canela y miel al servir."),
  recipe("Panqueques de avena y banana", "🥞", 4, "BOTH", ["desayuno", "freezer", "vegetariana"], 20, [
    q("Avena", 0.2), q("Banana", 0.25), q("Huevos", 0.25), q("Leche", 0.25), q("Canela", 0.02),
  ], "Procesar los ingredientes y cocinar porciones finas en sartén. Enfriar antes de congelar separados."),
  recipe("Budín de avena y manzana", "🍏", 8, "FREEZER_BATCH", ["desayuno", "freezer", "vegetariana"], 55, [
    q("Avena", 0.3), q("Harina", 0.15), q("Manzana", 0.4), q("Huevos", 0.25), q("Leche", 0.25), q("Canela", 0.03), q("Azúcar", 0.1),
  ], "Mezclar secos y húmedos, sumar la manzana y hornear hasta que el centro esté firme. Cortar en porciones para congelar."),
  recipe("Yogur con frutos rojos y nueces", "🍓", 1, "DAILY_FRESH", ["desayuno", "sin cocción", "vegetariana"], 5, [
    q("Yogur natural", 1), q("Frutos rojos congelados", 0.1), q("Nueces", 0.025), q("Avena", 0.04), q("Miel", 0.05),
  ], "Servir el yogur con los frutos apenas descongelados, avena, nueces y un hilo de miel."),
  recipe("Tostadas de palta y huevo", "🥑", 2, "DAILY_FRESH", ["desayuno", "rápida", "huevo"], 15, [
    q("Pan lactal", 0.25), q("Palta", 1), q("Huevos", 0.17), q("Limón", 0.08), q("Sal", 0.01),
  ], "Tostar el pan, pisar la palta con limón y coronar con huevo cocido o a la plancha."),
  recipe("Huevos revueltos con tomate", "🍳", 2, "DAILY_FRESH", ["rápida", "huevo", "económica"], 12, [
    q("Huevos", 0.25), q("Tomate", 0.25), q("Cebolla de verdeo", 1), q("Pan lactal", 0.2),
  ], "Saltear el tomate y el verdeo, incorporar los huevos batidos y revolver hasta el punto deseado."),
  recipe("Omelette de champiñones y queso", "🍄", 2, "DAILY_FRESH", ["rápida", "huevo", "vegetariana"], 18, [
    q("Huevos", 0.33), q("Champiñones", 0.18), q("Queso muzzarella", 0.1), q("Cebolla", 0.08),
  ], "Dorar cebolla y champiñones. Agregar los huevos, distribuir el queso y plegar cuando cuaje."),
  recipe("Tortilla de espinaca y queso", "🌿", 4, "BOTH", ["huevo", "vegetariana", "freezer"], 30, [
    q("Huevos", 0.5), q("Espinaca", 1), q("Queso rallado", 0.5), q("Cebolla", 0.2),
  ], "Saltear cebolla y espinaca, mezclar con huevo y queso y cocinar de ambos lados a fuego bajo."),
  recipe("Frittata de papa y cebolla", "🥔", 4, "BOTH", ["huevo", "económica", "freezer"], 40, [
    q("Huevos", 0.5), q("Papa", 0.65), q("Cebolla", 0.25), q("Queso rallado", 0.5),
  ], "Cocinar papa y cebolla hasta tiernas, sumar el huevo batido y terminar tapado o en horno."),
  recipe("Pollo al horno con papas", "🍗", 4, "BOTH", ["pollo", "horno", "familiar"], 60, [
    q("Pollo", 0.9), q("Papa", 0.9), q("Cebolla", 0.3), q("Limón", 0.15), q("Pimentón", 0.04), q("Aceite de girasol", 0.04),
  ], "Condimentar el pollo y acomodarlo con papas y cebolla. Hornear hasta dorar y terminar con limón."),
  recipe("Pollo al horno con tomate", "🍅", 4, "BOTH", ["pollo", "horno", "económica"], 55, [
    q("Pollo", 0.8), q("Tomate", 0.55), q("Cebolla", 0.25), q("Ajo", 0.02), q("Orégano", 0.03), q("Arroz", 0.3),
  ], "Hornear el pollo sobre tomate, cebolla, ajo y orégano. Servir con arroz cocido."),
  recipe("Arroz con pollo y verduras", "🍚", 6, "FREEZER_BATCH", ["pollo", "arroz", "freezer", "rendidor"], 50, [
    q("Pollo", 0.75), q("Arroz", 0.45), q("Mix de verduras congeladas", 0.45), q("Cebolla", 0.25), q("Pimentón", 0.04), q("Caldo de verduras", 0.5),
  ], "Dorar el pollo, sumar verduras, arroz y caldo. Cocinar tapado hasta que el arroz absorba el líquido."),
  recipe("Wok de pollo y verduras", "🥢", 4, "DAILY_FRESH", ["pollo", "rápida", "verduras"], 30, [
    q("Pollo", 0.65), q("Brócoli", 0.3), q("Morrón", 0.25), q("Zanahoria", 0.2), q("Cebolla", 0.18), q("Salsa de soja", 0.08), q("Arroz", 0.3),
  ], "Saltear el pollo a fuego fuerte, agregar las verduras y terminar con salsa de soja. Acompañar con arroz."),
  recipe("Curry de pollo y coco", "🍛", 6, "FREEZER_BATCH", ["pollo", "curry", "freezer", "rendidor"], 45, [
    q("Pollo", 0.8), q("Leche de coco", 1), q("Tomate triturado", 1), q("Cebolla", 0.25), q("Zanahoria", 0.25), q("Curry", 0.08), q("Arroz", 0.45),
  ], "Dorar pollo y cebolla, agregar curry, tomate, coco y zanahoria. Cocinar suave y servir con arroz."),
  recipe("Tacos de pollo y repollo", "🌮", 4, "DAILY_FRESH", ["pollo", "rápida", "fresca"], 30, [
    q("Pollo", 0.55), q("Tortillas de trigo", 1), q("Repollo", 0.3), q("Tomate", 0.25), q("Yogur natural", 0.5), q("Limón", 0.12),
  ], "Saltear el pollo condimentado. Rellenar las tortillas con repollo, tomate y salsa de yogur y limón."),
  recipe("Milanesas de pollo al horno", "🍗", 6, "FREEZER_BATCH", ["pollo", "freezer", "horno"], 50, [
    q("Pollo", 1), q("Pan rallado", 0.25), q("Huevos", 0.25), q("Ajo", 0.015), q("Perejil", 0.5), q("Calabaza", 0.8),
  ], "Pasar el pollo por huevo con ajo y perejil y luego por pan rallado. Hornear y acompañar con calabaza."),
  recipe("Ensalada de pollo y quinoa", "🥗", 4, "DAILY_FRESH", ["pollo", "fresca", "liviana"], 35, [
    q("Pollo", 0.45), q("Quinoa", 0.25), q("Pepino", 0.25), q("Tomate", 0.3), q("Rúcula", 1), q("Limón", 0.1), q("Aceite de oliva", 0.04),
  ], "Cocinar quinoa y pollo, dejar entibiar y mezclar con los vegetales y el aliño de limón."),
  recipe("Pollo al limón con boniato", "🍋", 4, "BOTH", ["pollo", "horno", "freezer"], 55, [
    q("Pollo", 0.75), q("Boniato", 0.8), q("Limón", 0.2), q("Ajo", 0.02), q("Mostaza", 0.15), q("Perejil", 0.5),
  ], "Marinar el pollo con limón, ajo y mostaza. Hornear junto al boniato y terminar con perejil."),
  recipe("Guiso de pollo y lentejas", "🥘", 8, "FREEZER_BATCH", ["pollo", "legumbres", "freezer", "rendidor"], 65, [
    q("Pollo", 0.7), q("Lentejas", 0.5), q("Puré de tomate", 1), q("Cebolla", 0.3), q("Zanahoria", 0.3), q("Calabaza", 0.45), q("Pimentón", 0.05),
  ], "Rehogar pollo y verduras, sumar lentejas, tomate y agua. Cocinar hasta que todo esté tierno y espeso."),
  recipe("Albóndigas con salsa de tomate", "🍝", 8, "FREEZER_BATCH", ["carne", "freezer", "familiar"], 60, [
    q("Carne picada", 1), q("Pan rallado", 0.18), q("Huevos", 0.17), q("Perejil", 0.5), q("Puré de tomate", 2), q("Cebolla", 0.25), q("Pasta seca", 1),
  ], "Formar albóndigas, dorarlas y terminar su cocción en salsa de tomate. Servir con pasta."),
  recipe("Pastel de carne y papa", "🥧", 8, "FREEZER_BATCH", ["carne", "freezer", "rendidor"], 75, [
    q("Carne picada", 0.85), q("Papa", 1.5), q("Cebolla", 0.35), q("Zanahoria", 0.25), q("Huevos", 0.17), q("Leche", 0.2), q("Queso rallado", 0.5),
  ], "Preparar un relleno de carne y verduras, cubrir con puré de papa y gratinar. Porcionar antes de congelar."),
  recipe("Chili con carne", "🌶️", 8, "FREEZER_BATCH", ["carne", "legumbres", "freezer", "rendidor"], 60, [
    q("Carne picada", 0.65), q("Porotos colorados cocidos", 2), q("Tomate triturado", 2), q("Cebolla", 0.3), q("Morrón", 0.25), q("Pimentón", 0.06), q("Arroz", 0.45),
  ], "Dorar la carne con cebolla y morrón, sumar porotos, tomate y condimentos. Cocinar lento y servir con arroz."),
  recipe("Salsa boloñesa rendidora", "🍝", 8, "FREEZER_BATCH", ["carne", "pasta", "freezer"], 55, [
    q("Carne picada", 0.7), q("Tomate triturado", 2), q("Cebolla", 0.3), q("Zanahoria", 0.25), q("Apio", 0.15), q("Pasta seca", 1),
  ], "Rehogar verduras, dorar la carne y sumar tomate. Cocinar a fuego bajo y servir con pasta."),
  recipe("Hamburguesas caseras con calabaza", "🍔", 6, "FREEZER_BATCH", ["carne", "freezer", "horno"], 45, [
    q("Carne picada", 0.9), q("Cebolla", 0.2), q("Ajo", 0.015), q("Pan rallado", 0.12), q("Huevos", 0.17), q("Calabaza", 0.9),
  ], "Mezclar y formar hamburguesas. Cocinar a la plancha o congelar crudas separadas; acompañar con calabaza asada."),
  recipe("Salteado de carne y brócoli", "🥦", 4, "DAILY_FRESH", ["carne", "rápida", "verduras"], 30, [
    q("Carne vacuna", 0.6), q("Brócoli", 0.45), q("Cebolla", 0.2), q("Salsa de soja", 0.08), q("Jengibre", 0.02), q("Arroz", 0.3),
  ], "Sellar la carne en tiras, sumar brócoli y cebolla y terminar con soja y jengibre. Servir con arroz."),
  recipe("Carne al horno con vegetales", "🥩", 6, "BOTH", ["carne", "horno", "familiar"], 90, [
    q("Carne vacuna", 1.1), q("Papa", 0.8), q("Zanahoria", 0.35), q("Cebolla", 0.35), q("Morrón", 0.25), q("Mostaza", 0.12),
  ], "Untar la carne con mostaza y hornear con los vegetales hasta que esté tierna. Reposar antes de cortar."),
  recipe("Empanadas de carne al horno", "🥟", 12, "FREEZER_BATCH", ["carne", "freezer", "horno"], 70, [
    q("Tapas de empanada", 1), q("Carne picada", 0.65), q("Cebolla", 0.45), q("Morrón", 0.18), q("Huevos", 0.17), q("Aceitunas", 0.5),
  ], "Cocinar el relleno, enfriar, armar las empanadas y hornear. También se pueden congelar antes de cocinar."),
  recipe("Tacos de carne y tomate", "🌮", 4, "DAILY_FRESH", ["carne", "rápida", "fresca"], 30, [
    q("Carne picada", 0.5), q("Tortillas de trigo", 1), q("Tomate", 0.3), q("Lechuga", 1), q("Cebolla", 0.15), q("Queso rallado", 0.5),
  ], "Dorar la carne con cebolla y condimentos. Armar los tacos con tomate, lechuga y queso."),
  recipe("Arroz salteado con carne", "🍚", 4, "DAILY_FRESH", ["carne", "arroz", "rápida"], 35, [
    q("Carne vacuna", 0.45), q("Arroz", 0.3), q("Arvejas congeladas", 0.15), q("Zanahoria", 0.18), q("Cebolla de verdeo", 2), q("Salsa de soja", 0.07),
  ], "Cocinar el arroz, saltear la carne y las verduras y unir todo a fuego fuerte con salsa de soja."),
  recipe("Cerdo a la mostaza con boniato", "🍖", 4, "BOTH", ["cerdo", "horno", "freezer"], 55, [
    q("Cerdo", 0.75), q("Boniato", 0.8), q("Mostaza", 0.2), q("Miel", 0.08), q("Cebolla", 0.25),
  ], "Cubrir el cerdo con mostaza y miel y hornear junto al boniato y la cebolla."),
  recipe("Wok de cerdo y repollo", "🥢", 4, "DAILY_FRESH", ["cerdo", "rápida", "verduras"], 30, [
    q("Cerdo", 0.55), q("Repollo", 0.4), q("Zanahoria", 0.2), q("Cebolla", 0.18), q("Salsa de soja", 0.08), q("Jengibre", 0.02), q("Arroz", 0.28),
  ], "Saltear el cerdo en tiras, sumar verduras y terminar con soja y jengibre. Acompañar con arroz."),
  recipe("Guiso de cerdo y porotos", "🥘", 8, "FREEZER_BATCH", ["cerdo", "legumbres", "freezer", "rendidor"], 70, [
    q("Cerdo", 0.7), q("Porotos secos", 0.5), q("Puré de tomate", 1), q("Calabaza", 0.5), q("Cebolla", 0.3), q("Zanahoria", 0.25), q("Pimentón", 0.05),
  ], "Dorar el cerdo, agregar verduras, porotos remojados y tomate. Cocinar hasta que quede tierno y cremoso."),
  recipe("Cerdo al horno con calabaza", "🎃", 6, "BOTH", ["cerdo", "horno", "familiar"], 70, [
    q("Cerdo", 1), q("Calabaza", 1), q("Cebolla", 0.3), q("Ajo", 0.02), q("Orégano", 0.04), q("Aceite de girasol", 0.04),
  ], "Condimentar y hornear el cerdo con calabaza y cebolla hasta dorar. Dejar reposar antes de servir."),
  recipe("Merluza al horno con papas", "🐟", 4, "DAILY_FRESH", ["pescado", "horno", "liviana"], 45, [
    q("Filetes de merluza", 0.7), q("Papa", 0.75), q("Cebolla", 0.25), q("Limón", 0.15), q("Perejil", 0.5),
  ], "Precocinar las papas, sumar la merluza y hornear hasta que el pescado se desarme fácilmente."),
  recipe("Merluza en papillote", "🐟", 4, "DAILY_FRESH", ["pescado", "liviana", "verduras"], 35, [
    q("Filetes de merluza", 0.65), q("Zapallito", 0.35), q("Zanahoria", 0.2), q("Puerro", 2), q("Limón", 0.12),
  ], "Cerrar porciones de pescado y verduras en paquetes de papel y hornear hasta que estén tiernos."),
  recipe("Tacos de pescado y repollo", "🌮", 4, "DAILY_FRESH", ["pescado", "rápida", "fresca"], 30, [
    q("Filetes de merluza", 0.55), q("Tortillas de trigo", 1), q("Repollo", 0.3), q("Yogur natural", 0.5), q("Limón", 0.14), q("Cilantro", 0.5),
  ], "Cocinar el pescado condimentado y servir en tortillas con repollo y salsa de yogur, limón y cilantro."),
  recipe("Arroz con atún y verduras", "🐟", 4, "BOTH", ["pescado", "arroz", "rápida"], 30, [
    q("Arroz", 0.32), q("Atún en lata", 2), q("Arvejas congeladas", 0.18), q("Choclo congelado", 0.18), q("Zanahoria", 0.18), q("Mayonesa", 0.12),
  ], "Cocinar el arroz y las verduras, dejar entibiar y mezclar con atún y un poco de mayonesa."),
  recipe("Pasta con atún y tomate", "🍝", 4, "BOTH", ["pescado", "pasta", "económica"], 30, [
    q("Pasta seca", 0.5), q("Atún en lata", 2), q("Tomate triturado", 1), q("Cebolla", 0.18), q("Ajo", 0.012), q("Orégano", 0.03),
  ], "Hacer una salsa rápida de tomate y cebolla, sumar el atún y mezclar con la pasta cocida."),
  recipe("Ensalada de garbanzos y atún", "🥗", 4, "DAILY_FRESH", ["pescado", "legumbres", "sin cocción"], 15, [
    q("Garbanzos cocidos", 2), q("Atún en lata", 2), q("Tomate", 0.3), q("Pepino", 0.25), q("Cebolla", 0.12), q("Limón", 0.12), q("Aceite de oliva", 0.04),
  ], "Escurrir garbanzos y atún, mezclar con los vegetales y condimentar con limón y aceite."),
];