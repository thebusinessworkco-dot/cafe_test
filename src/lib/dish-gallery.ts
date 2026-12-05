import type { MenuItem } from "@/types/cafe";

const PIZZA_GALLERY = [
  "/images/dishes/blistered-margherita-verde.jpg",
  "/images/dishes/smoked-pepper-olive.jpg",
  "/images/dishes/wild-mushroom-bianco.jpg",
];

const PASTA_GALLERY = [
  "/images/dishes/pasta.jpg",
  "/images/dishes/pasta-alt.jpg",
  "/images/dishes/penne-arrabbiata.jpg",
];

const LASAGNA_FONDUE_GALLERY = [
  "/images/dishes/lasagna-fondue.jpg",
];

const BREAD_BRUSCHETTA_GALLERY = [
  "/images/dishes/garlic-bread.jpg",
  "/images/dishes/rosemary-focaccia.jpg",
];

const FRIES_GALLERY = [
  "/images/dishes/fries.jpg",
  "/images/dishes/truffle-potato-wedges.jpg",
];

const MEXICAN_GALLERY = [
  "/images/dishes/nachos-mexican.jpg",
  "/images/dishes/tacos-mexican.jpg",
];

const SOUP_GALLERY = [
  "/images/dishes/soup-bowl.jpg",
  "/images/dishes/mushroom-soup.jpg",
];

const SALAD_GALLERY = [
  "/images/dishes/salad.jpg",
];

const MOMOS_GALLERY = [
  "/images/dishes/momos.jpg",
  "/images/dishes/momos-alt.jpg",
];

const BAO_GALLERY = [
  "/images/dishes/baos.jpg",
];

const WOK_RICE_GALLERY = [
  "/images/dishes/rice-noodles.jpg",
  "/images/dishes/hakka-noodles-chilli.jpg",
];

const GRAVY_STARTERS_GALLERY = [
  "/images/dishes/chilli-paneer.jpg",
  "/images/dishes/hakka-noodles-chilli.jpg",
];

const GRILL_SIZZLER_GALLERY = [
  "/images/dishes/sizzler-platter.jpg",
  "/images/dishes/wings-grill.jpg",
];

const MOCKTAIL_GALLERY = [
  "/images/dishes/mocktails-mojito.jpg",
  "/images/dishes/iced-tea-glass.jpg",
];

const ICED_TEA_GALLERY = [
  "/images/dishes/iced-tea-glass.jpg",
];

const SHAKE_GALLERY = [
  "/images/dishes/milkshake-oreo.jpg",
];

const COLD_COFFEE_GALLERY = [
  "/images/dishes/brown-butter-flat-white.jpg",
];

const DESSERT_GALLERY = [
  "/images/dishes/choco-lava.jpg",
  "/images/dishes/burnt-basque-cheesecake.jpg",
  "/images/dishes/espresso-tiramisu.jpg",
];

/**
 * Returns strictly category-accurate food photos for the item's preview,
 * keeping `item.image_url` first and never mixing unrelated food categories.
 */
export function getDishGalleryImages(item: MenuItem): string[] {
  const s = item.slug.toLowerCase();
  const n = item.name.toLowerCase();

  let pool: string[];
  if (item.procedural_type === "pizza" || n.includes("pizza") || s.startsWith("extra-") || s === "prawns" || s === "chicken") {
    pool = PIZZA_GALLERY;
  } else if (s.includes("cold-coffee")) {
    pool = COLD_COFFEE_GALLERY;
  } else if (s.includes("shake")) {
    pool = SHAKE_GALLERY;
  } else if (s.includes("ice-tea")) {
    pool = ICED_TEA_GALLERY;
  } else if (
    s.includes("mojito") || s.includes("lime-soda") || s.includes("margerita") ||
    s.includes("mango") || s.includes("guava") || s.includes("colada") ||
    s.includes("punch") || s.includes("sangria") || s.includes("sunset") ||
    s.includes("tropical") || s.includes("sunshine") || s.includes("rosy") ||
    s.includes("april") || s.includes("peppery") || s.includes("cranberry") ||
    s.includes("stone-oven-special") || s.includes("blue") || s.includes("italian-chocolate")
  ) {
    pool = MOCKTAIL_GALLERY;
  } else if (s.includes("choco-lava") || s.includes("brownie") || s.includes("cheese-cake")) {
    pool = DESSERT_GALLERY;
  } else if (
    s.includes("soup") || s.includes("thukpa") || s.includes("minestrone") ||
    s.includes("tom-yum") || s.includes("tom-kha") || s.includes("manchow") ||
    s.includes("lemon-coriander") || s.includes("five-treasure") || s.includes("sweet-corn") ||
    s.includes("hot-and-sour") || s.includes("rustic-fresh-tomato")
  ) {
    pool = SOUP_GALLERY;
  } else if (s.includes("salad")) {
    pool = SALAD_GALLERY;
  } else if (s.includes("lasagna") || s.includes("fondue") || s.includes("mezze")) {
    pool = LASAGNA_FONDUE_GALLERY;
  } else if (
    s.includes("pasta") || s.includes("arabiatta") || s.includes("alfredo") ||
    s.includes("aglio") || s.includes("pesto") || s.includes("pink-tango") ||
    s.includes("stroganoff")
  ) {
    pool = PASTA_GALLERY;
  } else if (s.includes("momo")) {
    pool = MOMOS_GALLERY;
  } else if (item.procedural_type === "burger" || s.includes("bao") || s.includes("prawns-chilly-basil")) {
    pool = BAO_GALLERY;
  } else if (s.includes("fries")) {
    pool = FRIES_GALLERY;
  } else if (s.includes("tacos") || s.includes("nachos") || s.includes("quesadilla")) {
    pool = MEXICAN_GALLERY;
  } else if (
    s.includes("garlic-bread") || s.includes("bruschetta") || s.includes("tom-chetta") ||
    s.includes("creamy-mushroom-corn") || s.includes("basil-chicken")
  ) {
    pool = BREAD_BRUSCHETTA_GALLERY;
  } else if (s.includes("rice") || s.includes("noodle") || s.includes("khowsuey") || s.includes("curry")) {
    pool = WOK_RICE_GALLERY;
  } else if (
    s.includes("sizzler") || s.includes("wings") || s.includes("grilled") ||
    s.includes("drumsticks") || s.includes("lollypop") || s.includes("thai-chilly-fish") ||
    item.image_url?.includes("wings-grill")
  ) {
    pool = GRILL_SIZZLER_GALLERY;
  } else {
    pool = GRAVY_STARTERS_GALLERY;
  }

  const primary = item.image_url && pool.includes(item.image_url) ? item.image_url : pool[0];
  return [primary, ...pool.filter((img) => img !== primary)].slice(0, 5);
}
