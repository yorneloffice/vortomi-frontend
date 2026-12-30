// What the person reads for each error code the server sends (vortomi-backend,
// src/http/domain-errors.ts and the routes). Codes stay English; sentences are Spanish.

const MESSAGES: Record<string, string> = {
  // Session and access
  missing_token: 'Tu sesión terminó. Vuelve a iniciar sesión.',
  invalid_token: 'Tu sesión venció. Vuelve a iniciar sesión.',
  unauthorized: 'Tu sesión venció. Vuelve a iniciar sesión.',
  no_account: 'Este correo no tiene acceso a ninguna empresa. Pide una invitación.',
  not_a_member: 'No tienes acceso a esta empresa.',
  company_unavailable: 'Esta empresa está suspendida o todavía no está activa. Escríbenos a soporte si crees que es un error.',
  admin_required: 'Solo la administración de la empresa puede hacer esto.',
  platform_admin_required: 'Solo nuestro equipo puede entrar a la consola.',
  second_factor_required: 'Para entrar a la consola necesitas el segundo factor.',

  // Inbox
  conversation_not_found: 'Esta conversación ya no está disponible para ti.',
  contact_not_found: 'Este contacto ya no está disponible para ti.',
  assignee_cannot_attend: 'Esa persona ya no está activa en el equipo. Elige a otra.',
  order_not_found: 'Ese pedido ya no existe o no lo puedes ver.',
  payment_reference_required: 'Escribe la referencia del pago antes de confirmar. Está en el detalle del pedido, junto al comprobante.',
  payment_reference_used: 'Esa referencia ya pagó otro pedido con el mismo método de pago. Revisa el comprobante antes de confirmar.',
  order_not_editable: 'Lo que se compró en este pedido ya no se puede cambiar.',
  order_without_lines: 'Falta decir qué compró. Complétalo en el pedido antes de confirmar.',
  order_quantity: 'Esa cantidad no se puede vender así. Revisa el mínimo del producto o usa un número entero.',
  not_a_payment_file: 'Solo se puede registrar como pago una foto o un documento que mandó el cliente.',
  payment_method_not_found: 'Ese método de pago ya no existe.',
  order_mismatch: 'La lista de métodos cambió mientras la ordenabas. Vuelve a intentarlo.',

  // Vortomi's plans (console)
  plan_not_found: 'Ese plan ya no existe.',
  plan_in_use: 'Ese plan lo tienen empresas: no se puede eliminar. Suspéndelo para que nadie más lo elija.',
  plan_name_taken: 'Ya existe un plan con ese nombre. Usa otro.',
  plan_unavailable: 'Ese plan no está activo. Elige otro o actívalo en Suscripciones → Planes.',
  subscription_exists: 'Esta empresa ya tiene un plan.',
  company_unpaid: 'Tu cuenta está suspendida por falta de pago. Ve a Suscripción para pagar.',
  // Payments to Vortomi (documentations/18 §5).
  invalid_bank: 'Elige el banco desde el que pagaste.',
  invalid_phone: 'Revisa el teléfono: lleva 7 dígitos después del código.',
  invalid_document: 'Revisa la cédula o el RIF del titular.',
  invalid_holder: 'Escribe el nombre del titular.',
  invalid_senderName: 'Escribe el nombre de quien envió.',
  invalid_senderContact: 'Escribe el correo o el teléfono de Zelle de quien envió.',
  invalid_sender: 'Escribe el Binance ID, el correo o el teléfono de quien envió.',
  invalid_senderEmail: 'Escribe el correo de PayPal de quien envió.',
  invalid_receivedBy: 'Escribe quién recibió el pago.',
  invalid_reference: 'La referencia no tiene el formato de este método. Revísala.',
  reference_required: 'Escribe la referencia del pago.',
  method_unavailable: 'Ese método de pago ya no está disponible. Elige otro.',
  rate_missing: 'Vortomi todavía no tiene su tasa del día: no se puede calcular el pago en bolívares. Intenta más tarde.',
  invalid_proof: 'El comprobante debe ser una imagen (JPG, PNG o WebP) o un PDF de hasta 5 MB.',
  proof_required: 'Adjunta el comprobante de tu pago.',
  proof_store_unavailable: 'No pudimos guardar el comprobante. Intenta de nuevo en unos minutos.',
  payment_date_future: 'La fecha del pago no puede ser futura.',
  payment_date_too_old: 'Pasaron más de 7 días desde este pago. Comunícate con un agente autorizado de Vortomi para resolverlo.',
  payment_in_review: 'Ya tienes un pago en revisión. Cuando lo revisemos podrás enviar otro.',
  subscription_reference_used: 'Esa referencia ya se usó en otro pago con este método.',
  payment_not_found: 'Ese pago ya no existe.',
  payment_not_editable: 'Solo se puede corregir un pago rechazado.',
  no_subscription: 'Todavía no tienes un plan. Elige tu plan para poder pagarlo.',
  months_fixed: 'Ya hay un pago aprobado de este cobro: sus meses no se pueden cambiar.',
  payment_not_in_review: 'Ese pago ya fue revisado.',
  receipt_not_found: 'Ese pago todavía no tiene recibo.',
  exemption_exists: 'Esta empresa ya está exonerada. Usa «Cambiar» para modificarla.',
  exemption_not_found: 'Esta empresa no está exonerada.',
  exemption_end_past: 'El último día exonerado debe ser hoy o un día después.',
  exemption_payment_in_review: 'Tiene un pago en revisión: apruébalo o recházalo antes de exonerarla.',
  company_exempt: 'Vortomi te exoneró del pago: no necesitas elegir un plan.',
  mention_not_member: 'Solo puedes mencionar a alguien de tu equipo.',
  service_window_closed: 'Pasaron más de 24 horas desde el último mensaje del cliente. Solo puedes enviarle una plantilla aprobada.',
  send_in_progress: 'Este mensaje ya se está enviando.',

  // Templates
  conversation_taken: 'Ese cliente ya tiene una conversación que atiende otra persona. Pídele a un administrador que te la asigne.',
  template_not_usable:'Esa plantilla no se puede enviar: no está aprobada por Meta o es de otra cuenta de WhatsApp.',
  invalid_template: 'La plantilla no es válida: revisa los {{1}}, {{2}}… y que cada uno tenga su ejemplo.',
  template_exists: 'Ya existe una plantilla con ese nombre e idioma.',

  // Company data
  tag_not_found: 'Esa etiqueta ya no existe.',
  tag_name_taken: 'Ya existe una etiqueta con ese nombre.',
  unknown_tag: 'Una de las etiquetas ya no existe.',
  contact_exists: 'Ya hay un contacto con ese teléfono en ese número.',
  invalid_quantity: 'Ese producto se cuenta entero: usa cantidades sin decimales.',
  fractional_stock: 'Hay existencias con decimales (por ejemplo 12,5): ajústalas a un número entero antes de vender por esa unidad.',
  owner_not_member: 'El responsable tiene que ser alguien activo de tu equipo.',

  // Company fields (block B)
  custom_field_not_found: 'Ese dato ya no existe.',
  field_limit: 'Llegaste al máximo de 30 datos: borra uno que no uses para crear otro.',
  invalid_field: 'Revisa el dato: una lista necesita al menos una opción, y solo los datos de productos van por categoría.',
  invalid_field_value: 'Falta un dato obligatorio o una respuesta no es válida. Revisa los datos de la ficha.',
  field_label_taken: 'Ya tienes un dato con ese nombre.',
  field_option_taken: 'Esa opción ya está en la lista.',
  unknown_category: 'Una de las categorías elegidas ya no existe.',

  // Business types and the welcome (block C)
  unknown_business_type: 'Ese rubro ya no está en la lista. Elige otro.',
  business_type_exists: 'Ya hay un rubro con ese nombre en la lista.',
  quick_reply_not_found: 'Esa respuesta rápida ya no existe.',
  shortcut_taken: 'Ese atajo ya lo usa otra respuesta rápida.',
  stage_not_found: 'Esa etapa ya no existe.',
  agent_document_not_found: 'Esa ficha ya no existe. Recarga la página.',
  agent_document_exists: 'Esa ficha sugerida ya está llena. Recarga la página y edítala.',
  agent_document_limit: 'Llegaste al máximo de fichas: borra una que no uses para crear otra.',
  agent_unavailable: 'Los ajustes del agente no están disponibles en este momento.',
  ai_models_outdated: 'La lista de inteligencias artificiales cambió. Recarga la página.',
  ai_model_key_missing: 'Esa inteligencia artificial no tiene clave. Agrégala primero en Railway.',
  stage_name_taken: 'Ya existe una etapa con ese nombre.',
  stage_in_use: 'Esa etapa todavía tiene contactos. Muévelos a otra antes de borrarla.',

  // Inventory
  inventory_item_not_found: 'Ese producto ya no existe.',
  sku_taken: 'Ese código ya lo usa otro producto de la empresa.',
  insufficient_stock: 'No hay suficientes unidades disponibles.',
  invalid_movement: 'La cantidad no corresponde al tipo de movimiento.',
  category_not_found: 'Esa categoría ya no existe.',
  category_name_taken: 'Ya existe una categoría con ese nombre.',
  category_in_use: 'Esa categoría todavía tiene productos. Cámbialos de categoría antes de borrarla.',
  variant_type_not_found: 'Ese tipo de variante ya no existe.',
  variant_option_not_found: 'Ese valor ya no existe o no es de este tipo.',
  variant_type_name_taken: 'Ya existe un tipo de variante con ese nombre.',
  variant_option_taken: 'Ese valor ya existe en este tipo.',
  variant_option_repeated: 'Ese valor ya lo usa otra variante del producto.',
  variant_type_in_use: 'Ese tipo lo usan productos. Cámbiales el tipo antes de borrarlo.',
  variant_option_in_use: 'Ese valor lo usan variantes. No se puede borrar mientras tanto.',
  variant_type_locked: 'El tipo de este producto no se puede cambiar: sus variantes ya usan sus valores.',
  invalid_variant: 'Cada variante debe tener su valor (o su nombre, si el producto no tiene tipo).',

  // Team and invitations
  member_not_found: 'Esa persona ya no está en el equipo.',
  channel_not_found: 'Ese número ya no está en la empresa.',
  channel_digits_mismatch: 'Esos no son los 4 últimos dígitos del número. Revísalos y prueba otra vez.',
  channel_already_removed: 'Ese número ya estaba desconectado de Vortomi.',
  channel_removed: 'Este número se desconectó de Vortomi: la conversación queda como historial y ya no se puede escribir desde aquí.',
  unknown_channel: 'Uno de los números no es de esta empresa.',
  last_admin: 'La empresa no puede quedarse sin administración. Nombra a otra persona antes.',
  cannot_disable_self: 'No puedes desactivarte a ti mismo.',
  already_member: 'Esa persona ya está en el equipo.',
  invitation_exists: 'Ya hay una invitación abierta para ese correo. Puedes generar un enlace nuevo desde la lista.',
  invitation_not_found: 'Esta invitación no existe, ya se usó o fue anulada.',
  invitation_expired: 'Esta invitación venció. Pide a quien te invitó un enlace nuevo.',
  invitation_email_mismatch: 'Esta invitación es para otro correo. Entra con el correo al que te invitaron.',
  email_in_use: 'Ese correo ya tiene otra cuenta. Inicia sesión con ella para aceptar.',

  // Password links (mockup web-30)
  owner_protected: 'El dueño de la empresa sigue siendo administrador. Para cambiarlo, escríbele a Vortomi.',
  owner_required: 'Solo el dueño de la empresa puede dar enlaces para restablecer la contraseña.',
  member_elsewhere: 'Esa persona también trabaja en otra empresa: su contraseña solo la puede restablecer Vortomi.',
  staff_member: 'Esa persona es del staff de Vortomi: su contraseña se restablece desde la consola.',
  owner_not_admin: 'El nuevo dueño tiene que ser administrador activo de la empresa.',
  owner_exists: 'La empresa ya tiene dueño. Recarga la página e inténtalo de nuevo.',
  reset_not_found: 'Este enlace no existe, ya se usó o se cambió por uno más nuevo.',
  reset_expired: 'Este enlace venció. Pide uno nuevo a quien te lo dio.',
  reset_unavailable: 'Restablecer contraseñas no está disponible en este momento. Escríbele a Vortomi.',
  weak_password: 'Esa contraseña es muy débil. Elige otra más larga.',

  // Platform console
  tenant_not_found: 'Esa empresa ya no existe.',
  waba_taken: 'Esa cuenta de WhatsApp ya pertenece a otra empresa de la plataforma.',
  phone_number_taken: 'Ese número ya está conectado a una empresa de la plataforma.',
  email_taken: 'Ese correo ya lo usa otra cuenta de Vortomi. Escribe otro.',
  member_is_staff: 'Esa persona es de nuestro equipo de la consola: su acceso se maneja en Equipo.',
  email_change_unavailable: 'Cambiar correos no está disponible en este momento.',
  number_not_in_account: 'Ese número no está en esa cuenta de WhatsApp. Búscalo de nuevo.',
  token_required: 'Para esa cuenta hace falta el token de acceso.',
  already_platform_admin: 'Esa persona ya entra a la consola.',
  platform_admin_not_found: 'Esa persona ya no es administradora de la consola.',
  not_on_yourself: 'Eso no se puede hacer sobre tu propia cuenta. Pídeselo a otro administrador de la consola.',
  not_a_draft: 'Esta empresa ya está registrada: invita a sus administradores desde su ficha.',
  not_discardable: 'Solo se puede descartar un alta a medias que todavía no tiene número, personas ni invitaciones. Para lo demás usa «Dar de baja».',
  meta_refused:
    'Meta no deja ver esa cuenta con ese token. Revisa el identificador y que en Meta Business el usuario del sistema tenga asignadas la cuenta de WhatsApp y también su «cuenta de mensajes».',
  meta_token_invalid: 'Meta rechazó el token: está mal copiado, venció o fue revocado. Genera uno nuevo y pégalo otra vez.',
  meta_permission_denied:
    'El token no tiene permiso para esto. Si la cuenta es de otra empresa, Meta solo lo permite cuando nos apruebe el acceso avanzado.',
  signup_unavailable: 'La conexión con WhatsApp todavía no está disponible. Escríbenos a soporte y la hacemos contigo.',
  signup_code_rejected: 'El permiso de Meta venció antes de poder guardarlo. Pulsa «Conectar WhatsApp» otra vez y termina los pasos sin pausas largas.',
  signup_address_mismatch: 'Meta no aceptó la confirmación de nuestro sistema. Tu número está bien: el problema es nuestro. Escríbenos y dinos «código M-1».',
  signup_app_rejected: 'Meta no reconoció a Vortomi. Tu número está bien: el problema es nuestro. Escríbenos y dinos «código M-2».',
  signup_exchange_failed: 'No pudimos terminar la conexión con Meta. Pulsa «Conectar WhatsApp» otra vez; si se repite, escríbenos y dinos «código M-3».',
  signup_number_unclear: 'Meta no nos dijo cuál de tus números elegiste. Escríbenos y lo terminamos contigo.',
  signup_grant_mismatch: 'Meta no nos dio permiso sobre esa cuenta. Vuelve a conectar y acepta todos los permisos que pide.',

  // A company's own API as its catalog (Ajustes → Inventario)
  catalog_url_invalid: 'Esa dirección no es válida. Debe empezar por https:// y no llevar usuario ni contraseña.',
  catalog_url_private: 'Esa dirección es de una red privada. Hace falta una que se pueda abrir desde internet.',
  catalog_unreachable: 'No pudimos llegar a esa dirección. Revisa que esté bien escrita y que el sistema esté encendido.',
  catalog_redirected: 'Esa dirección reenvía a otra. Pega la dirección final, la que muestra los productos.',
  catalog_denied: 'El sistema no dio permiso: falta la clave de acceso o no es correcta.',
  catalog_http_error: 'El sistema respondió con un error. Revisa la dirección o inténtalo en un momento.',
  catalog_not_json: 'Esa dirección no entrega los datos en JSON. Pide a quien hizo tu sistema el enlace de la API, no el de la página web.',
  catalog_too_large: 'La lista es demasiado grande: el máximo son 5.000 productos o 5 MB.',
  catalog_paged: 'Esa API entrega los productos por páginas y solo veríamos una parte. Pide un enlace que los devuelva todos juntos.',
  catalog_no_products: 'La dirección respondió, pero no encontramos una lista de productos con precio.',
  catalog_fields_missing: 'La API ya no trae los datos elegidos. Prueba la conexión y confírmalos otra vez.',
  catalog_key_needed: 'La dirección es de otro sistema: por seguridad, escribe su clave de nuevo o quítala.',
  catalog_not_connected: 'Esta empresa ya no tiene una API conectada. Recarga la página.',
  catalog_too_many_tests: 'Se probó muchas veces seguidas. Espera unos minutos e inténtalo de nuevo.',

  // Generic
  invalid_request: 'Hay datos que no son válidos. Revisa el formulario.',
  bad_request: 'La solicitud no es válida.',
  network: 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
  internal: 'Algo falló de nuestro lado. Inténtalo de nuevo en un momento.',
  unexpected: 'Algo salió mal. Inténtalo de nuevo.',
};

/** Spanish sentence for an error code; unknown codes fall back by HTTP status. */
export function errorMessage(code: string, status: number): string {
  const known = MESSAGES[code];
  if (known) return known;
  if (status === 401) return MESSAGES['invalid_token']!;
  if (status === 403) return 'No tienes permiso para hacer esto.';
  if (status === 404) return 'Eso ya no está disponible.';
  if (status === 409 || status === 422) return 'No se pudo guardar: revisa los datos e inténtalo de nuevo.';
  if (status >= 500) return MESSAGES['internal']!;
  return MESSAGES['unexpected']!;
}
