import type { CatalogAudience } from './catalog-source.models';

/** The same screen speaks to the owner in the panel and about the company in the console. */
export const CATALOG_TEXTS: Record<CatalogAudience, {
  lead: string; use: string; on: string; off: string; first: string; connect: string; connectLead: string; addressHint: string; previewTitle: string;
  askOn: string; askOff: string; managed: string; removeManaged: string;
}> = {
  company: {
    lead: 'Elige de dónde saca el agente tus productos y precios.',
    use: 'Usar la API de mi empresa',
    on: 'Encendido: el agente lee los productos de tu API.',
    off: 'Apagado: el agente lee el inventario de Vortomi. Tu conexión queda guardada.',
    first: 'Apagado: el agente lee el inventario de Vortomi. Para usar tu API, conéctala aquí abajo.',
    connect: 'Conecta tu API',
    connectLead: 'Dinos dónde está tu lista de productos.',
    addressHint: 'El enlace que devuelve tu lista. Te lo da quien hizo tu sistema.',
    previewTitle: 'Así lo verá tu agente',
    askOn: 'El agente dirá a tus clientes los productos y precios de tu API, y dejará de usar el inventario de Vortomi.',
    askOff: 'El agente volverá a usar el inventario de Vortomi. Revisa que tus productos y precios estén al día ahí. Tu conexión queda guardada.',
    managed: 'Esta conexión la preparó el equipo de Vortomi para tu sistema. Puedes apagarla o quitarla cuando quieras.',
    removeManaged: 'Para volver a conectarla igual, tendrías que pedírselo al equipo de Vortomi.',
  },
  console: {
    lead: 'De dónde saca el agente los productos y precios de esta empresa.',
    use: 'Usar la API de la empresa',
    on: 'Encendido: el agente lee los productos de la API de la empresa.',
    off: 'Apagado: el agente lee el inventario de Vortomi. La conexión queda guardada.',
    first: 'Apagado: el agente lee el inventario de Vortomi. Para usar la API de la empresa, conéctala aquí abajo.',
    connect: 'Conecta la API de la empresa',
    connectLead: 'Dónde está su lista de productos.',
    addressHint: 'El enlace que devuelve la lista. Lo da quien hizo el sistema de la empresa.',
    previewTitle: 'Así lo verá su agente',
    askOn: 'El agente dirá a los clientes de esta empresa los productos y precios de su API, y dejará de usar el inventario de Vortomi.',
    askOff: 'El agente volverá a usar el inventario de Vortomi de esta empresa. La conexión queda guardada.',
    managed: 'Esta conexión la preparó nuestro equipo para el sistema de la empresa. Se puede apagar o quitar.',
    removeManaged: 'Para volver a conectarla hay que hacerlo con el comando del servidor.',
  },
};
