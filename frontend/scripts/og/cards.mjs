// Texts and art of the Open Graph cards. `file` is the path under public/og, `art` names pictures in ART_DIR (first one is the main one).
import { readFileSync } from "node:fs";
import { CreditCard, FileText, MessageSquareText, Newspaper, Phone, RotateCcw, ShieldCheck, Tags, Truck, Vote } from "lucide-react";

export const ART_DIR = "brand-src/og";

const categories = JSON.parse(readFileSync(new URL("./categories.json", import.meta.url), "utf8"));

const pages = [
  { file: "default", eyebrow: "فروشگاه اینترنتی", title: "لوازم خانگی و آشپزخانه", subtitle: "یخچال، لباسشویی و اجاق گاز", art: ["top-freezer-refrigerator", "automatic-washing-machine", "electric-kettle"] },
  { file: "products", eyebrow: "هوم‌پلاس", title: "همه‌ی محصولات", subtitle: "فیلتر بر اساس برند، قیمت و ویژگی", art: ["gas-stove-with-oven", "stick-vacuum-cleaner", "food-processor"] },
  { file: "amazing", eyebrow: "هوم‌پلاس", title: "پیشنهادهای شگفت‌انگیز", subtitle: "لوازم خانگی با قیمت ویژه", art: ["espresso-machine"], badge: "٪" },
  { file: "categories", eyebrow: "هوم‌پلاس", title: "دسته‌بندی کالاها", subtitle: "از یخچال و لباسشویی تا لوازم آشپزخانه", art: ["dishwasher", "table-fan", "cookware-set"] },
  { file: "brands", eyebrow: "هوم‌پلاس", title: "خرید بر اساس برند", subtitle: "محصولات هر برند در یک صفحه", icon: Tags },
  { file: "articles", eyebrow: "هوم‌پلاس", title: "مقالات و راهنمای خرید", subtitle: "لوازم خانگی و آشپزخانه", icon: Newspaper },
  { file: "contact", eyebrow: "هوم‌پلاس", title: "ارتباط با ما", subtitle: "تلفن، آدرس و پیام‌رسان‌ها", icon: Phone },
  { file: "shipping", eyebrow: "راهنمای خرید", title: "هزینه و زمان ارسال", subtitle: "روش‌های ارسال و پیگیری مرسوله", icon: Truck },
  { file: "payment-methods", eyebrow: "راهنمای خرید", title: "روش‌های پرداخت", subtitle: "پرداخت آنلاین، اعتباری و اقساطی", icon: CreditCard },
  { file: "return-policy", eyebrow: "راهنمای خرید", title: "شرایط مرجوعی کالا", subtitle: "مهلت، شرایط و روش بازگرداندن کالا", icon: RotateCcw },
  { file: "privacy", eyebrow: "هوم‌پلاس", title: "حریم خصوصی", subtitle: "چه اطلاعاتی نگه می‌داریم و چرا", icon: ShieldCheck },
  { file: "terms", eyebrow: "هوم‌پلاس", title: "شرایط و قوانین", subtitle: "حقوق و تعهدات خریدار و فروشگاه", icon: FileText },
  { file: "feedback", eyebrow: "هوم‌پلاس", title: "انتقادات و پیشنهادات", subtitle: "نظر یا شکایت خود را برای ما بنویسید", icon: MessageSquareText },
  { file: "surveys", eyebrow: "هوم‌پلاس", title: "نظرسنجی‌ها", subtitle: "چند پرسش کوتاه درباره‌ی فروشگاه", icon: Vote },
];

/** Frames without a picture: the site places the real product photo or article cover on them (src/lib/og/compose.ts). */
const frames = [
  { file: "frame-product", eyebrow: "فروشگاه اینترنتی", title: "هوم‌پلاس", subtitle: "لوازم خانگی و آشپزخانه", frame: true },
  { file: "frame-article", eyebrow: "هوم‌پلاس", title: "مقاله و راهنمای خرید", subtitle: "لوازم خانگی و آشپزخانه", frame: true },
];

const categoryCards = categories.map(({ slug, title, parent, art }) => ({
  file: `category/${slug}`,
  eyebrow: parent ?? "دسته‌بندی کالاها",
  title,
  subtitle: "خرید آنلاین از هوم‌پلاس",
  art: [art ?? slug],
}));

export const cards = [...pages, ...frames, ...categoryCards];
