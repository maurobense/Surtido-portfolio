ALTER TABLE "Ingredient"
ADD COLUMN "purchaseUnitQuantity" DECIMAL(10, 3),
ADD COLUMN "soldByWeight" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Ingredient"
SET
  "purchaseUnitQuantity" = CASE
    WHEN "defaultUnit"::text = 'KILOGRAM' THEN 0.1
    WHEN "defaultUnit"::text IN ('GRAM', 'MILLILITER') THEN 10
    ELSE 1
  END,
  "soldByWeight" = "defaultUnit"::text IN ('KILOGRAM', 'GRAM', 'MILLILITER');

UPDATE "Ingredient" AS ingredient
SET
  "purchaseUnitQuantity" = rule.quantity,
  "soldByWeight" = rule.sold_by_weight
FROM (
  VALUES
    ('Acelga', 0.45, false),
    ('Ajo', 0.1, false),
    ('Apio', 0.2, false),
    ('Berenjena', 0.5, true),
    ('Brócoli', 0.5, false),
    ('Calabaza', 1, false),
    ('Champiñones', 0.2, false),
    ('Choclo', 2, false),
    ('Coliflor', 0.9, true),
    ('Remolacha', 0.3, false),
    ('Pollo', 1, true),
    ('Carne picada', 0.25, false),
    ('Cerdo', 0.5, false),
    ('Chorizo', 0.5, true),
    ('Leche', 1, false),
    ('Queso muzzarella', 0.05, true),
    ('Arvejas congeladas', 0.4, false),
    ('Brócoli congelado', 0.5, false),
    ('Choclo congelado', 0.45, false),
    ('Espinaca congelada', 0.45, false),
    ('Filetes de merluza', 0.4, false),
    ('Frutos rojos congelados', 0.5, false),
    ('Mix de verduras congeladas', 0.5, false),
    ('Aceite de girasol', 0.9, false),
    ('Aceite de oliva', 0.5, false),
    ('Salsa de soja', 0.5, false),
    ('Vinagre', 0.9, false),
    ('Arroz', 1, false),
    ('Arroz integral', 1, false),
    ('Avena', 0.5, false),
    ('Azúcar', 1, false),
    ('Cacao amargo', 0.6, false),
    ('Cuscús', 0.5, false),
    ('Garbanzos secos', 0.4, false),
    ('Harina', 1, false),
    ('Harina de maíz', 1, false),
    ('Lentejas', 0.4, false),
    ('Maní', 0.5, false),
    ('Nueces', 0.08, false),
    ('Pan rallado', 0.5, false),
    ('Polenta', 0.45, false),
    ('Porotos secos', 0.5, false),
    ('Quinoa', 0.45, false),
    ('Sal', 0.5, false),
    ('Semillas de chía', 0.15, false),
    ('Semillas de girasol', 0.15, false)
) AS rule(name, quantity, sold_by_weight)
WHERE ingredient.name = rule.name;
