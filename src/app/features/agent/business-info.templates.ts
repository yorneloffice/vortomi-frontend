import type { ChoiceQuestion, InfoQuestion, TextQuestion } from './business-info.models';

/**
 * The questions of «Usar plantilla», by business type (mockup web-58). They never ask for prices,
 * opening hours, delivery or payment methods: the agent reads those from their own sections, and
 * a second copy here would end up contradicting them.
 */

const WARRANTY: ChoiceQuestion = {
  id: 'warranty',
  kind: 'choice',
  show: 'menu',
  label: '¿Das garantía?',
  options: [
    { value: '1_month', label: 'Sí, 1 mes', text: 'Damos 1 mes de garantía' },
    { value: '3_months', label: 'Sí, 3 meses', text: 'Damos 3 meses de garantía' },
    { value: '6_months', label: 'Sí, 6 meses', text: 'Damos 6 meses de garantía' },
    { value: '1_year', label: 'Sí, 1 año', text: 'Damos 1 año de garantía' },
    { value: 'depends', label: 'Depende del producto', text: 'La garantía depende del producto y la confirma una persona de la empresa' },
    { value: 'none', label: 'No', text: 'No damos garantía' },
  ],
};

const EXCHANGES: ChoiceQuestion = {
  id: 'exchanges',
  kind: 'choice',
  show: 'menu',
  label: '¿Aceptas cambios?',
  options: [
    { value: '3_days', label: 'Sí, hasta 3 días después', text: 'Aceptamos cambios hasta 3 días después de la compra' },
    { value: '7_days', label: 'Sí, hasta 7 días después', text: 'Aceptamos cambios hasta 7 días después de la compra' },
    { value: '15_days', label: 'Sí, hasta 15 días después', text: 'Aceptamos cambios hasta 15 días después de la compra' },
    { value: '30_days', label: 'Sí, hasta 30 días después', text: 'Aceptamos cambios hasta 30 días después de la compra' },
    { value: 'none', label: 'No', text: 'No aceptamos cambios' },
  ],
};

/** The answers of «¿Trabajas por encargo?» that make its details worth asking. */
const TO_ORDER = ['only', 'both'] as const;

const FOOD: InfoQuestion[] = [
  {
    id: 'to_order',
    kind: 'choice',
    show: 'list',
    label: '¿Trabajas por encargo?',
    options: [
      { value: 'only', label: 'Sí, solo por encargo', text: 'Trabajamos solo por encargo' },
      { value: 'both', label: 'Por encargo y también hay listo', text: 'Tenemos productos listos y también trabajamos por encargo' },
      { value: 'ready', label: 'No, todo está listo para llevar', text: 'Todo lo que vendemos está listo para llevar' },
    ],
  },
  {
    id: 'lead_time',
    kind: 'choice',
    show: 'menu',
    label: '¿Con cuánta anticipación?',
    detailOf: { id: 'to_order', values: TO_ORDER },
    options: [
      { value: '1_day', label: '1 día', text: 'con 1 día de anticipación' },
      { value: '2_days', label: '2 días', text: 'con 2 días de anticipación' },
      { value: '3_days', label: '3 días', text: 'con 3 días de anticipación' },
      { value: '5_days', label: '5 días', text: 'con 5 días de anticipación' },
      { value: '1_week', label: '1 semana', text: 'con 1 semana de anticipación' },
    ],
  },
  {
    id: 'deposit',
    kind: 'choice',
    show: 'menu',
    label: '¿Pides un abono?',
    hint: 'El agente se lo dice al cliente, pero los pedidos de Vortomi se cobran por el total: el abono lo coordinas tú.',
    detailOf: { id: 'to_order', values: TO_ORDER },
    options: [
      { value: '30', label: 'Sí, el 30 %', text: 'con un abono del 30 % que coordina una persona de la empresa' },
      { value: '50', label: 'Sí, el 50 %', text: 'con un abono del 50 % que coordina una persona de la empresa' },
      { value: 'none', label: 'No', text: 'sin abono' },
    ],
  },
  {
    id: 'custom',
    kind: 'choice',
    show: 'menu',
    label: '¿Haces pedidos personalizados?',
    options: [
      { value: 'flavours', label: 'Sí, sabores', text: 'Hacemos pedidos personalizados en sabores' },
      { value: 'flavours_and_design', label: 'Sí, sabores y decoración', text: 'Hacemos pedidos personalizados en sabores y decoración' },
      { value: 'none', label: 'No', text: 'No hacemos pedidos personalizados' },
    ],
  },
  {
    // No «sin alérgenos»: the agent would promise something that can hurt a customer.
    id: 'allergens',
    kind: 'choice',
    show: 'menu',
    label: '¿Tus productos tienen alérgenos?',
    options: [
      { value: 'common', label: 'Sí: gluten, leche, huevo o frutos secos', text: 'Nuestros productos pueden contener gluten, leche, huevo o frutos secos' },
      { value: 'ask', label: 'Depende del producto', text: 'Los alérgenos dependen del producto y los confirma una persona de la empresa' },
    ],
  },
];

const AUTO_PARTS: InfoQuestion[] = [
  {
    id: 'vehicle',
    kind: 'choice',
    show: 'list',
    label: '¿Qué datos del vehículo necesitas?',
    options: [
      { value: 'basic', label: 'Marca, modelo y año', text: 'Para buscar un repuesto necesitamos la marca, el modelo y el año del vehículo' },
      { value: 'engine', label: 'También el motor', text: 'Para buscar un repuesto necesitamos la marca, el modelo, el año y el motor del vehículo' },
      { value: 'serial', label: 'También el serial de carrocería', text: 'Para buscar un repuesto necesitamos la marca, el modelo, el año y el serial de carrocería del vehículo' },
    ],
  },
  {
    id: 'origin',
    kind: 'choice',
    show: 'menu',
    label: '¿Son originales o genéricos?',
    options: [
      { value: 'original', label: 'Originales', text: 'Vendemos repuestos originales' },
      { value: 'generic', label: 'Genéricos', text: 'Vendemos repuestos genéricos' },
      { value: 'both', label: 'De los dos', text: 'Vendemos repuestos originales y genéricos' },
    ],
  },
  WARRANTY,
  EXCHANGES,
];

const APPAREL: InfoQuestion[] = [
  {
    id: 'sizes',
    kind: 'text',
    label: '¿Qué tallas manejas?',
    placeholder: 'Ej.: de la S a la XL, calzado del 35 al 42',
    maxLength: 120,
    write: (value) => `Tallas que manejamos: ${value}`,
  },
  EXCHANGES,
  {
    id: 'wholesale',
    kind: 'choice',
    show: 'menu',
    label: '¿Vendes al mayor?',
    options: [
      { value: 'from_6', label: 'Sí, desde 6 piezas', text: 'Vendemos al mayor desde 6 piezas' },
      { value: 'from_12', label: 'Sí, desde 12 piezas', text: 'Vendemos al mayor desde 12 piezas' },
      { value: 'only', label: 'Solo al mayor', text: 'Vendemos solo al mayor' },
      { value: 'none', label: 'No', text: 'No vendemos al mayor' },
    ],
  },
  {
    id: 'layaway',
    kind: 'choice',
    show: 'menu',
    label: '¿Apartas productos?',
    hint: 'El agente se lo dice al cliente, pero no aparta nada: eso lo hace tu equipo.',
    options: [
      { value: '7_days', label: 'Sí, hasta 7 días', text: 'Apartamos productos hasta por 7 días' },
      { value: '15_days', label: 'Sí, hasta 15 días', text: 'Apartamos productos hasta por 15 días' },
      { value: '30_days', label: 'Sí, hasta 30 días', text: 'Apartamos productos hasta por 30 días' },
      { value: 'none', label: 'No', text: 'No apartamos productos' },
    ],
  },
];

/** «Otro», and every type that does not have its own questions yet. */
const GENERAL: InfoQuestion[] = [
  {
    id: 'about',
    kind: 'text',
    label: '¿Qué hace tu negocio?',
    placeholder: 'Ej.: vendemos plantas y materos',
    maxLength: 200,
    write: (value) => value.charAt(0).toUpperCase() + value.slice(1),
  },
  WARRANTY,
  EXCHANGES,
];

const address: TextQuestion = {
  id: 'address',
  kind: 'text',
  label: 'Dirección',
  placeholder: 'Ej.: Av. Bolívar, Valencia',
  maxLength: 200,
  write: (value) => `Estamos en ${value}`,
};

const instagram: TextQuestion = {
  id: 'instagram',
  kind: 'text',
  label: 'Instagram',
  placeholder: 'Ej.: @tunegocio',
  maxLength: 100,
  write: (value) => `Instagram: ${instagramHandle(value)}`,
};

const BY_TYPE = new Map<string, InfoQuestion[]>([
  ['food', FOOD],
  ['auto_parts', AUTO_PARTS],
  ['apparel', APPAREL],
]);

export function questionsFor(businessType: string): InfoQuestion[] {
  return [...(BY_TYPE.get(businessType) ?? GENERAL), address, instagram];
}

/** "@name" from "name", "@name" or the profile's link. */
function instagramHandle(value: string): string {
  const name = value.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '').replace(/^@/, '');
  return `@${name}`;
}
