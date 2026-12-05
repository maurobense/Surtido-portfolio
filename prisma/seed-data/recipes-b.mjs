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

export const recipesB = [
  recipe("Tortilla de atún y cebolla", "🐟", 4, "BOTH", ["pescado", "huevo", "rápida"], 25, [
    q("Atún en lata", 2), q("Huevos", 0.42), q("Cebolla", 0.25), q("Perejil", 0.5), q("Queso rallado", 0.5),
  ], "Mezclar el atún con cebolla salteada, huevo y queso. Cocinar de ambos lados a fuego bajo."),
  recipe("Lentejas estofadas con verduras", "🥘", 8, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer", "rendidor"], 60, [
    q("Lentejas", 0.55), q("Puré de tomate", 1), q("Cebolla", 0.3), q("Zanahoria", 0.3), q("Calabaza", 0.45), q("Morrón", 0.2), q("Pimentón", 0.05),
  ], "Rehogar las verduras, sumar lentejas, tomate y agua. Cocinar hasta que las lentejas estén tiernas."),
  recipe("Curry de garbanzos y calabaza", "🍛", 6, "FREEZER_BATCH", ["legumbres", "vegetariana", "curry", "freezer"], 45, [
    q("Garbanzos cocidos", 3), q("Calabaza", 0.65), q("Leche de coco", 1), q("Tomate triturado", 1), q("Cebolla", 0.25), q("Curry", 0.08), q("Arroz", 0.4),
  ], "Saltear cebolla y curry, agregar calabaza, tomate y coco. Sumar garbanzos y servir con arroz."),
  recipe("Chili vegetariano de dos porotos", "🌶️", 8, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer", "rendidor"], 45, [
    q("Porotos colorados cocidos", 2), q("Porotos negros cocidos", 2), q("Tomate triturado", 2), q("Cebolla", 0.3), q("Morrón", 0.25), q("Choclo congelado", 0.25), q("Pimentón", 0.06), q("Arroz", 0.45),
  ], "Rehogar cebolla y morrón, sumar el resto y cocinar hasta integrar sabores. Servir con arroz."),
  recipe("Hamburguesas de lentejas", "🫘", 8, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer"], 50, [
    q("Lentejas", 0.45), q("Avena", 0.18), q("Cebolla", 0.25), q("Zanahoria", 0.2), q("Huevos", 0.17), q("Pimentón", 0.04),
  ], "Cocinar y pisar las lentejas, mezclar con el resto y formar hamburguesas. Dorar o congelar separadas."),
  recipe("Falafel al horno", "🧆", 6, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer"], 55, [
    q("Garbanzos secos", 0.5), q("Cebolla", 0.2), q("Ajo", 0.02), q("Perejil", 1), q("Cilantro", 0.5), q("Comino", 0.05), q("Yogur natural", 1),
  ], "Procesar garbanzos remojados con aromáticos, formar bolitas y hornear. Servir con yogur condimentado."),
  recipe("Guiso de porotos y calabaza", "🎃", 8, "FREEZER_BATCH", ["legumbres", "vegetariana", "freezer", "económica"], 65, [
    q("Porotos secos", 0.55), q("Calabaza", 0.75), q("Puré de tomate", 1), q("Cebolla", 0.3), q("Zanahoria", 0.25), q("Pimentón", 0.05),
  ], "Cocinar los porotos remojados con verduras y tomate hasta lograr un guiso espeso y tierno."),
  recipe("Risotto simple de champiñones", "🍄", 4, "DAILY_FRESH", ["vegetariana", "arroz", "cremosa"], 40, [
    q("Arroz", 0.35), q("Champiñones", 0.35), q("Cebolla", 0.18), q("Caldo de verduras", 1), q("Queso rallado", 1), q("Crema de leche", 0.5),
  ], "Saltear champiñones y reservar. Cocinar el arroz agregando caldo de a poco y terminar con queso y crema."),
  recipe("Arroz primavera con huevo", "🌽", 4, "BOTH", ["huevo", "arroz", "económica", "rápida"], 30, [
    q("Arroz", 0.32), q("Huevos", 0.25), q("Arvejas congeladas", 0.18), q("Choclo congelado", 0.18), q("Zanahoria", 0.18), q("Cebolla de verdeo", 2),
  ], "Cocinar el arroz y saltearlo con verduras y huevo revuelto. Terminar con verdeo."),
  recipe("Quinoa con vegetales asados", "🥗", 4, "BOTH", ["vegetariana", "fresca", "freezer"], 45, [
    q("Quinoa", 0.3), q("Berenjena", 0.3), q("Zapallito", 0.3), q("Morrón", 0.25), q("Cebolla", 0.2), q("Limón", 0.1), q("Aceite de oliva", 0.04),
  ], "Asar los vegetales y mezclarlos con quinoa cocida y aliño de limón. Sirve tibio o frío."),
  recipe("Cuscús con garbanzos y verduras", "🥣", 4, "BOTH", ["legumbres", "vegetariana", "rápida"], 25, [
    q("Cuscús", 0.3), q("Garbanzos cocidos", 2), q("Tomate", 0.25), q("Pepino", 0.22), q("Morrón", 0.18), q("Perejil", 0.5), q("Limón", 0.1),
  ], "Hidratar el cuscús y mezclar con garbanzos, vegetales y limón. Dejar reposar antes de servir."),
  recipe("Pasta con pesto de espinaca", "🌿", 4, "DAILY_FRESH", ["vegetariana", "pasta", "rápida"], 25, [
    q("Pasta seca", 0.5), q("Espinaca", 1), q("Nueces", 0.07), q("Queso rallado", 1), q("Ajo", 0.012), q("Aceite de oliva", 0.08),
  ], "Procesar espinaca, nueces, queso, ajo y aceite. Mezclar con la pasta y un poco de agua de cocción."),
  recipe("Pasta con berenjena y tomate", "🍆", 4, "BOTH", ["vegetariana", "pasta", "económica"], 35, [
    q("Pasta seca", 0.5), q("Berenjena", 0.45), q("Tomate triturado", 1), q("Cebolla", 0.18), q("Ajo", 0.012), q("Orégano", 0.03),
  ], "Dorar la berenjena, sumar cebolla, ajo y tomate. Cocinar unos minutos y mezclar con la pasta."),
  recipe("Lasaña de berenjena", "🍆", 6, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 70, [
    q("Berenjena", 0.9), q("Pasta para lasaña", 1), q("Tomate triturado", 2), q("Queso muzzarella", 0.45), q("Queso rallado", 1), q("Cebolla", 0.2),
  ], "Intercalar láminas de berenjena asada, pasta, salsa y quesos. Hornear hasta gratinar y dejar asentar."),
  recipe("Tarta de espinaca y ricota", "🥧", 6, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 55, [
    q("Tapas de tarta", 1), q("Espinaca", 2), q("Ricota", 1), q("Huevos", 0.25), q("Cebolla", 0.2), q("Queso rallado", 0.5),
  ], "Mezclar espinaca salteada con ricota, huevo y queso. Rellenar la masa y hornear hasta dorar."),
  recipe("Tarta de zapallito y queso", "🥒", 6, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 55, [
    q("Tapas de tarta", 1), q("Zapallito", 0.9), q("Cebolla", 0.25), q("Huevos", 0.33), q("Queso muzzarella", 0.2), q("Queso rallado", 0.5),
  ], "Saltear zapallito y cebolla hasta secar, mezclar con huevo y queso y hornear dentro de la masa."),
  recipe("Tortilla española de papa", "🥔", 6, "BOTH", ["huevo", "vegetariana", "económica"], 50, [
    q("Papa", 1), q("Cebolla", 0.35), q("Huevos", 0.58), q("Aceite de girasol", 0.12), q("Sal", 0.01),
  ], "Cocinar papa y cebolla lentamente, mezclar con huevo y cuajar la tortilla de ambos lados."),
  recipe("Shakshuka con garbanzos", "🍳", 4, "DAILY_FRESH", ["huevo", "legumbres", "vegetariana"], 35, [
    q("Huevos", 0.33), q("Garbanzos cocidos", 1), q("Tomate triturado", 2), q("Cebolla", 0.22), q("Morrón", 0.2), q("Pimentón", 0.04), q("Pan lactal", 0.3),
  ], "Cocinar tomate, cebolla, morrón y garbanzos. Hacer huecos, agregar los huevos y tapar hasta cuajar."),
  recipe("Sopa crema de calabaza", "🥣", 6, "FREEZER_BATCH", ["vegetariana", "sopa", "freezer", "económica"], 45, [
    q("Calabaza", 1.2), q("Cebolla", 0.25), q("Zanahoria", 0.2), q("Caldo de verduras", 1), q("Crema de leche", 0.5),
  ], "Cocinar las verduras con caldo hasta que estén tiernas, procesar y terminar con crema."),
  recipe("Sopa de lentejas y tomate", "🥣", 8, "FREEZER_BATCH", ["legumbres", "sopa", "freezer", "rendidor"], 55, [
    q("Lentejas", 0.45), q("Tomate triturado", 1), q("Cebolla", 0.25), q("Zanahoria", 0.25), q("Apio", 0.18), q("Caldo de verduras", 1),
  ], "Rehogar las verduras, sumar lentejas, tomate, caldo y agua. Cocinar hasta que las lentejas estén tiernas."),
  recipe("Minestrone de verduras", "🍲", 8, "FREEZER_BATCH", ["vegetariana", "sopa", "freezer"], 55, [
    q("Porotos colorados cocidos", 2), q("Pasta seca", 0.35), q("Tomate triturado", 1), q("Zapallito", 0.3), q("Zanahoria", 0.25), q("Apio", 0.18), q("Cebolla", 0.25), q("Caldo de verduras", 1),
  ], "Cocinar verduras y tomate con caldo, sumar porotos y pasta al final y dejar hasta que todo esté tierno."),
  recipe("Crema de brócoli y queso", "🥦", 6, "FREEZER_BATCH", ["vegetariana", "sopa", "freezer"], 40, [
    q("Brócoli", 0.8), q("Papa", 0.45), q("Cebolla", 0.22), q("Caldo de verduras", 1), q("Queso crema", 1),
  ], "Hervir brócoli, papa y cebolla en caldo. Procesar y mezclar con queso crema fuera del fuego."),
  recipe("Polenta con tuco", "🍅", 6, "BOTH", ["vegetariana", "económica", "rendidor"], 35, [
    q("Polenta", 0.5), q("Tomate triturado", 2), q("Cebolla", 0.25), q("Zanahoria", 0.2), q("Queso rallado", 1), q("Orégano", 0.03),
  ], "Cocinar un tuco de tomate y verduras. Preparar la polenta y servir con salsa y queso."),
  recipe("Pizza casera de muzzarella", "🍕", 8, "FREEZER_BATCH", ["vegetariana", "freezer", "horno"], 90, [
    q("Harina", 0.65), q("Levadura seca", 0.5), q("Puré de tomate", 1), q("Queso muzzarella", 0.5), q("Orégano", 0.04), q("Aceite de oliva", 0.04),
  ], "Amasar y dejar levar. Precocinar las bases, cubrir con tomate y queso y terminar en horno fuerte."),
  recipe("Quesadillas de porotos negros", "🫓", 4, "DAILY_FRESH", ["legumbres", "vegetariana", "rápida"], 25, [
    q("Tortillas de trigo", 1), q("Porotos negros cocidos", 2), q("Queso muzzarella", 0.25), q("Choclo congelado", 0.18), q("Tomate", 0.22), q("Cilantro", 0.5),
  ], "Rellenar tortillas con porotos, choclo y queso, dorar de ambos lados y servir con tomate y cilantro."),
];