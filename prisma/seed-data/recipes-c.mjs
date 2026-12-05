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

export const recipesC = [
  recipe("Burritos de arroz y porotos", "🌯", 6, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer"], 40, [
    q("Tortillas de trigo", 1.5), q("Arroz", 0.3), q("Porotos negros cocidos", 2), q("Choclo congelado", 0.2), q("Morrón", 0.2), q("Queso muzzarella", 0.22),
  ], "Rellenar tortillas con arroz, porotos, vegetales y queso. Dorar o envolver individualmente para congelar."),
  recipe("Wraps de hummus y vegetales", "🥙", 4, "DAILY_FRESH", ["legumbres", "vegetariana", "sin cocción"], 20, [
    q("Tortillas de trigo", 1), q("Garbanzos cocidos", 2), q("Aceite de oliva", 0.05), q("Limón", 0.12), q("Ajo", 0.01), q("Zanahoria", 0.2), q("Pepino", 0.22), q("Rúcula", 1),
  ], "Procesar garbanzos con aceite, limón y ajo. Untar las tortillas y completar con vegetales frescos."),
  recipe("Ensalada mediterránea de quinoa", "🥗", 4, "DAILY_FRESH", ["vegetariana", "fresca", "rápida"], 25, [
    q("Quinoa", 0.28), q("Tomate", 0.3), q("Pepino", 0.25), q("Aceitunas", 0.5), q("Queso muzzarella", 0.16), q("Limón", 0.1), q("Aceite de oliva", 0.04),
  ], "Cocinar y enfriar la quinoa. Mezclar con vegetales, aceitunas, queso y aliño de limón."),
  recipe("Ensalada tibia de boniato y garbanzos", "🍠", 4, "BOTH", ["legumbres", "vegetariana", "fresca"], 40, [
    q("Boniato", 0.7), q("Garbanzos cocidos", 2), q("Rúcula", 1), q("Cebolla", 0.15), q("Semillas de girasol", 0.05), q("Limón", 0.1), q("Aceite de oliva", 0.04),
  ], "Asar boniato y cebolla, sumar garbanzos para dorarlos y servir sobre rúcula con semillas."),
  recipe("Zapallitos rellenos de quinoa", "🥒", 6, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 55, [
    q("Zapallito", 1.2), q("Quinoa", 0.28), q("Cebolla", 0.22), q("Morrón", 0.18), q("Puré de tomate", 1), q("Queso rallado", 1),
  ], "Ahuecar los zapallitos, rellenar con quinoa y verduras salteadas, cubrir con queso y hornear."),
  recipe("Berenjenas rellenas de carne", "🍆", 6, "FREEZER_BATCH", ["carne", "freezer", "horno"], 65, [
    q("Berenjena", 1.2), q("Carne picada", 0.55), q("Cebolla", 0.25), q("Tomate triturado", 1), q("Queso muzzarella", 0.22), q("Pimentón", 0.04),
  ], "Asar las berenjenas, retirar parte de la pulpa y mezclarla con carne y tomate. Rellenar y gratinar."),
  recipe("Canelones de espinaca y ricota", "🌿", 8, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 75, [
    q("Canelones secos", 1), q("Espinaca", 2), q("Ricota", 2), q("Puré de tomate", 2), q("Queso rallado", 1), q("Cebolla", 0.2),
  ], "Rellenar los canelones con espinaca, ricota y cebolla. Cubrir con salsa y queso y hornear."),
  recipe("Ñoquis con salsa de tomate", "🍅", 4, "DAILY_FRESH", ["vegetariana", "pasta", "rápida"], 25, [
    q("Ñoquis frescos", 2), q("Tomate triturado", 1), q("Cebolla", 0.18), q("Ajo", 0.012), q("Queso rallado", 1),
  ], "Preparar una salsa rápida de tomate. Hervir los ñoquis hasta que suban y servir con salsa y queso."),
  recipe("Fideos salteados con verduras", "🍜", 4, "DAILY_FRESH", ["vegetariana", "rápida", "verduras"], 30, [
    q("Pasta seca", 0.5), q("Brócoli", 0.28), q("Morrón", 0.22), q("Zanahoria", 0.2), q("Cebolla", 0.18), q("Salsa de soja", 0.08), q("Jengibre", 0.018),
  ], "Cocinar la pasta al dente y saltearla a fuego fuerte con verduras, soja y jengibre."),
  recipe("Sopa de pollo con fideos", "🍲", 8, "FREEZER_BATCH", ["pollo", "sopa", "freezer", "rendidor"], 60, [
    q("Pollo", 0.65), q("Fideos para sopa", 1), q("Zanahoria", 0.3), q("Apio", 0.2), q("Puerro", 2), q("Cebolla", 0.22), q("Caldo de verduras", 1),
  ], "Cocinar pollo y verduras en abundante agua con caldo. Desmenuzar el pollo y sumar los fideos al final."),
  recipe("Croquetas de atún y papa", "🐟", 8, "FREEZER_BATCH", ["pescado", "freezer", "económica"], 50, [
    q("Atún en lata", 3), q("Papa", 0.85), q("Huevos", 0.25), q("Pan rallado", 0.22), q("Cebolla de verdeo", 2), q("Perejil", 0.5),
  ], "Mezclar puré de papa con atún y verdeo, formar croquetas, empanar y hornear. Congelar antes o después."),
  recipe("Croquetas de brócoli y queso", "🥦", 8, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 50, [
    q("Brócoli", 0.7), q("Queso muzzarella", 0.22), q("Huevos", 0.25), q("Pan rallado", 0.24), q("Cebolla", 0.18), q("Queso rallado", 0.5),
  ], "Picar el brócoli cocido, mezclar con queso y huevo, formar croquetas, empanar y hornear."),
  recipe("Arroz con lentejas y cebolla", "🫘", 6, "BOTH", ["legumbres", "vegetariana", "económica", "rendidor"], 45, [
    q("Arroz", 0.35), q("Lentejas", 0.32), q("Cebolla", 0.55), q("Comino", 0.04), q("Yogur natural", 1),
  ], "Cocinar arroz y lentejas. Dorar mucha cebolla lentamente, mezclar una parte y usar el resto por encima."),
  recipe("Paella simple de pollo y chorizo", "🥘", 8, "BOTH", ["pollo", "cerdo", "arroz", "rendidor"], 55, [
    q("Arroz", 0.55), q("Pollo", 0.55), q("Chorizo", 0.3), q("Arvejas congeladas", 0.2), q("Morrón", 0.22), q("Cebolla", 0.25), q("Caldo de verduras", 1), q("Pimentón", 0.05),
  ], "Dorar pollo y chorizo, sumar verduras, arroz y caldo. Cocinar sin revolver hasta que el arroz esté listo."),
  recipe("Gratín de papa y brócoli", "🥔", 6, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 60, [
    q("Papa", 1), q("Brócoli", 0.6), q("Crema de leche", 1), q("Queso muzzarella", 0.3), q("Queso rallado", 1), q("Ajo", 0.012),
  ], "Intercalar papa precocida y brócoli, cubrir con crema y quesos y hornear hasta gratinar."),
  recipe("Bowl mexicano de arroz", "🥑", 4, "DAILY_FRESH", ["legumbres", "vegetariana", "fresca"], 35, [
    q("Arroz", 0.3), q("Porotos negros cocidos", 2), q("Choclo congelado", 0.18), q("Tomate", 0.25), q("Palta", 1), q("Lechuga", 1), q("Limón", 0.1),
  ], "Servir arroz con porotos y choclo calientes y completar con tomate, palta, lechuga y limón."),
  recipe("Medallones de quinoa y zanahoria", "🥕", 8, "FREEZER_BATCH", ["vegetariana", "freezer", "económica"], 50, [
    q("Quinoa", 0.38), q("Zanahoria", 0.3), q("Cebolla", 0.22), q("Huevos", 0.25), q("Avena", 0.15), q("Queso rallado", 0.5),
  ], "Mezclar quinoa cocida con verduras, huevo y avena. Formar medallones y dorar o congelar separados."),
  recipe("Curry de coliflor y arvejas", "🍛", 6, "FREEZER_BATCH", ["vegetariana", "curry", "freezer"], 45, [
    q("Coliflor", 0.85), q("Arvejas congeladas", 0.25), q("Leche de coco", 1), q("Tomate triturado", 1), q("Cebolla", 0.25), q("Curry", 0.08), q("Arroz", 0.4),
  ], "Saltear cebolla y curry, sumar coliflor, tomate y coco. Agregar arvejas al final y servir con arroz."),
  recipe("Wok de tofu y verduras", "🥢", 4, "DAILY_FRESH", ["vegetariana", "tofu", "rápida"], 30, [
    q("Tofu", 2), q("Brócoli", 0.3), q("Morrón", 0.22), q("Zanahoria", 0.2), q("Salsa de soja", 0.08), q("Jengibre", 0.018), q("Arroz integral", 0.3),
  ], "Dorar el tofu, sumar las verduras a fuego fuerte y terminar con soja y jengibre. Servir con arroz."),
  recipe("Pastel de lentejas y papa", "🥧", 8, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer", "rendidor"], 70, [
    q("Lentejas", 0.5), q("Papa", 1.35), q("Cebolla", 0.3), q("Zanahoria", 0.25), q("Puré de tomate", 1), q("Leche", 0.2), q("Queso rallado", 0.5),
  ], "Preparar un relleno espeso de lentejas y verduras, cubrir con puré de papa y gratinar."),
  recipe("Empanadas de verduras y queso", "🥟", 12, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 65, [
    q("Tapas de empanada", 1), q("Espinaca", 1), q("Zapallito", 0.45), q("Cebolla", 0.3), q("Queso muzzarella", 0.28), q("Huevos", 0.17),
  ], "Cocinar y enfriar el relleno, armar las empanadas y hornear. Se pueden congelar crudas."),
  recipe("Avena horneada con frutos rojos", "🫐", 8, "FREEZER_BATCH", ["desayuno", "vegetariana", "freezer"], 45, [
    q("Avena", 0.4), q("Leche", 0.65), q("Huevos", 0.25), q("Frutos rojos congelados", 0.3), q("Banana", 0.25), q("Miel", 0.12), q("Canela", 0.03),
  ], "Mezclar todos los ingredientes, hornear hasta cuajar y cortar en porciones para heladera o freezer."),
  recipe("Tostadas de sardina y tomate", "🐟", 2, "DAILY_FRESH", ["pescado", "rápida", "sin cocción"], 10, [
    q("Pan lactal", 0.25), q("Sardinas en lata", 1), q("Tomate", 0.2), q("Limón", 0.08), q("Perejil", 0.5),
  ], "Tostar el pan y cubrir con tomate, sardinas, limón y perejil."),
  recipe("Pizza de vegetales asados", "🍕", 8, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 95, [
    q("Harina", 0.65), q("Levadura seca", 0.5), q("Puré de tomate", 1), q("Queso muzzarella", 0.42), q("Berenjena", 0.25), q("Morrón", 0.2), q("Cebolla", 0.18), q("Orégano", 0.04),
  ], "Preparar y levar la masa, precocinar la base y cubrir con salsa, queso y vegetales asados."),
  recipe("Ensalada de pollo, repollo y manzana", "🥗", 4, "DAILY_FRESH", ["pollo", "fresca", "rápida"], 25, [
    q("Pollo", 0.45), q("Repollo", 0.35), q("Manzana", 0.25), q("Zanahoria", 0.18), q("Yogur natural", 1), q("Mostaza", 0.08), q("Limón", 0.08),
  ], "Cocinar y desmenuzar el pollo. Mezclar con repollo, manzana y zanahoria y aliñar con yogur y mostaza."),
  recipe("Arroz integral con tofu crocante", "🍚", 4, "BOTH", ["vegetariana", "tofu", "freezer"], 40, [
    q("Arroz integral", 0.32), q("Tofu", 2), q("Mix de verduras congeladas", 0.35), q("Salsa de soja", 0.08), q("Pasta de maní", 0.12), q("Limón", 0.08),
  ], "Dorar el tofu, saltear las verduras y servir con arroz integral y salsa de maní, soja y limón."),
];