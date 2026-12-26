/* ============================================================================
   BANCOS ACTIVOS DEL GRUPO DE WHATSAPP (PROMO 2016)
   Extraído de conversations3_69160a14.js tras retirar los arcos legados.
   ============================================================================ */

/* ------------------- BANCOS DEL GRUPO (nuevos) ----------------------- */
/* Opciones de Fede para responder al grupo, por familia de la escena. */
const WHATSAPP_GROUP_FEDE_BANK = {
  social: {
    humor: ['Este grupo necesita un comité de orden, y me postulo con el lema "más asado, menos audios" 😂', 'Yo diría que la paloma jefe está detrás de todo esto, pero nadie me cree 😂', 'Guardo este chat para el museo de los planes perdidos, piso 3 😅'],
    sincere: ['Yo me sumo. La verdad es que extraño estas juntadas más de lo que contaba.', 'Confirmo: ese día no lo muevo por nada.', 'Voy, y gracias por tenerme en cuenta aunque estuve alejado un tiempo.'],
    curt: ['Yo voy. Avisá día y hora.', 'Confirmo. Nada más.', 'Sumado. Lo vemos ahí.'],
    mysterious: ['Yo voy... y llevo algo que va a levantar más de una ceja 👀', 'Confirmado. Tengo una novedad para ese día, pero no la adelanto 😏', 'Me sumo... y ese día hay algo que quiero contarles a todos.']
  },
  food: {
    humor: ['Yo llevo pan y hielo, que es lo que nadie quiere traer y todos necesitamos 😂', 'Mi plato fuerte es el pan. No lo subestimen: sin pan no hay asado 😂', 'Llevo postre, pero advierto: puede ser helado o puede ser vergüenza 😅'],
    sincere: ['Yo colaboro con lo que haga falta. Denme algo que no sea el fuego y va bien.', 'Puedo llevar algo, diganme qué falta y lo compro.', 'Cuento conmigo para lo que sea, aunque sea ir temprano a ayudar.'],
    curt: ['Llevo pan. Listo.', 'Lo que falte, avisá.', 'Puedo colaborar con algo simple.'],
    mysterious: ['Llevo un plato sorpresa, pero el jurado decide si se habla o no 👀', 'Tengo una idea de comida que va a levantar debate, la traigo 😏', 'Voy a llevar algo... y si sale bien, me hago cargo de la comida del año que viene también.']
  },
  fitness: {
    humor: ['Estoy entrenando para poder comer doble el día del asado, es mi plan real 😂', 'Mi preparación física para el asado ya empezó: se llama "aguantar la carga de Gonza" 😅', 'Vengo entrenando. El objetivo: no quedar sin aire en el primer brindis 😂'],
    sincere: ['Estoy entrenando de a poco, pero voy en serio. El día 30 me voy a presentar bien.', 'Vengo con la rutina al día. El reencuentro me sirve de fecha.', 'Estoy sosteniendo el plan. No es espectacular, pero es constante.'],
    curt: ['Estoy entrenando. Va bien.', 'Siguo con la rutina, sin más.', 'Bien, constante. Nada espectacular.'],
    mysterious: ['Estoy entrenando con un objetivo que todavía no cuento... el día 30 se nota 👀', 'Vengo mejor de lo que se ve en las fotos, pero eso se confirma el día 30 😏', 'Hay un cambio que se va a notar... prefiero que se vea solo.']
  }
};

/* Reacción del grupo al mensaje de Fede: CADA NPC con SU voz.
   El que responde es quien Fede contestó (no un remitente al azar). */
const WHATSAPP_GROUP_REACTION_BANK = {
  gonza: {
    humor: ['JAJAJAJA te zarpaste, hermano. Este mensaje va directo a los clásicos del grupo 😂', 'Te lo banco con risa y todo, hermano 😂', 'No puedo, hermano, me hiciste el día 😂'],
    sincere: ['Eso es de hombre, hermano. Te banco por decirlo así.', 'Buenísimo lo que dijiste. Se nota que estás bien.', 'Dale, hermano, con eso alcanza. Nos vemos ahí.'],
    curt: ['Dale, anotado entonces. Nos vemos ahí, hermano.', 'Bien ahí, corto y claro como siempre 😂', 'Listo, está dicho. Sigo yo.'],
    mysterious: ['¿Y eso? Ahora me quedé con la mosca, hermano 😂', 'Capas que sos... vos siempre con algo guardado, eh 😏', 'Contá, contá, que me morí. O no contes, vale, igual te sigo picando 😂']
  },
  cami: {
    humor: ['JAJAJA Fede, por favor 😂 Te bancamos igual.', 'Me hiciste reír de verdad 😂', 'Este mensaje merece captura para el álbum del grupo 😂'],
    sincere: ['Qué lindo leer eso, Fede 💛', 'Gracias por decirlo así, de verdad.', 'Se te escucha bien, Fede. Me alegra.'],
    curt: ['Dale, anotado. Sin apuro.', 'Perfecto, corto y claro.', 'Bien, entonces listo. Seguimos después.'],
    mysterious: ['Uy, eso es un adelanto oficial, ¿no? 👀', 'Ahora sí que me quedé picando, Fede 😅', 'Vos también andás con capítulo propio, veo...']
  },
  lucas: {
    humor: ['Jajaja, buenísimo 😂 No esperaba menos.', 'Ese mensaje me acomodó el día 😂', 'Jajaja, te salió bien, la verdad.'],
    sincere: ['Bien ahí, Fede. Se te nota más presente.', 'Lo decís bien y se nota que es en serio.', 'Con eso alcanza, gracias por sumarte.'],
    curt: ['Dale, con eso alcanza. Seguimos.', 'Anotado. Simple y claro.', 'Perfecto.'],
    mysterious: ['Interesante... eso se puede leer de dos maneras, ¿eh?', 'Ahora tengo una pregunta nueva, gracias a vos 😅', 'Suena a que hay historia detrás de eso.']
  },
  marcos: {
    humor: ['Anotado para la crónica del grupo 😂', 'Ese mensaje necesita subtítulos, pero está bien 😂', 'Jajaja. Suficiente desastre por hoy.'],
    sincere: ['Bien dicho. Lo tomo como confirmación oficial.', 'Claro y directo, se agradece.', 'Va. Con eso me organizo.'],
    curt: ['Corto, claro, eficiente. Como debe ser.', 'Dale. Cerramos el tema entonces.', 'Perfecto.'],
    mysterious: ['Ese mensaje dejó más preguntas que respuestas, Fede.', 'Interesante. Voy a esperar el día 30, entonces.', 'Anotado en la carpeta de "cosas que Fede no cuenta" 👀']
  },
  barbero: {
    humor: ["¡Jajaja, m'hijo! Buenísimo 😂", 'Ese mensaje me hizo reír, campeón 😂', "¡Jajaja! Tenés más chiste que antes, se nota 😂"],
    sincere: ["Eso me alegra, m'hijo. Se te escucha bien.", 'Bien dicho, campeón. Te esperamos ahí.', "Con eso alcanza, m'hijo. Nos vemos."],
    curt: ['Dale, campeón. Anotado.', 'Perfecto, así se habla.', 'Listo, entonces.'],
    mysterious: ["¿Y eso, m'hijo? Ahora me quedé con la duda 😅", 'Bueno, bueno... ya sé que el 30 va a ser interesante.', 'Te guardo la pregunta para cuando vengas por el corte, ¿eh?']
  },
  coach: {
    humor: ['Jajaja, buen mensaje. Lo tomo como entrenamiento social 😂', 'Ese humor es nuevo, Fede. Se está viendo el progreso 😂', 'Jajaja, dale. Hasta en eso sos constante.'],
    sincere: ['Bien ahí, Fede. Eso es actitud.', 'Confirmación recibida. Nos vemos ahí.', 'Eso se agradece. El 30 va a estar bueno.'],
    curt: ['Confirmado, entonces. Directo y sin vueltas.', 'Dale. Anotado.', 'Perfecto.'],
    mysterious: ['¿Y esa novedad? Ahora tengo una variable nueva en el plan 😅', 'Interesante. Anoto "esperar el día 30" en el calendario 👀', 'Suena a que hay preparación de por medio. Bien, eso es método.']
  }
};

/* Segundo NPC que se suma después de la reacción ({name} = quien reaccionó). */
const WHATSAPP_GROUP_FOLLOWON_BANK = {
  cami: ['Banco lo que dijo {name}. Entonces queda así: día confirmado y quien falte cuenta la excusa 😊', 'Yo estaba pensando lo mismo que {name}. Va saliendo el plan, ¿eh?', 'Bueno, si {name} está, yo también. Que no falte nadie más 😊'],
  gonza: ['LO QUE DIJO {name} ES DE SABIO. Va anotado en el acta del grupo 😂', 'Con {name} de acuerdo 100%. Y el que se pierda paga el hielo, ¿eh?', 'Dale, {name} lo dijo todo. Yo solo sumo el ruido de siempre 😂'],
  lucas: ['De acuerdo con {name}. Si cada uno confirma antes del día 20, esto sale redondo.', '{name} tiene razón. Mejor definirlo ya y no a último momento.', 'Banco lo de {name}. Lo demás son detalles.'],
  marcos: ['Con {name} de acuerdo. Anoto la hora definitiva yo y nadie discute más, ¿eh? 😏', '{name} resumió todo. Cierro el debate por hoy.', 'Lo de {name} va al acta. Yo sumo el desastre de siempre 😂'],
  barbero: ["Lo que dijo {name} está bien dicho, m'hijo. Así se hace.", 'Con {name} de acuerdo. Yo sumo la ensalada, como siempre.', "Dale, {name} tiene razón. El barrio siempre vuelve, ¿eh?"],
  coach: ['Lo de {name} es exactamente el enfoque correcto. Confirmen con tiempo y todo sale.', '{name} tiene razón: constancia también para los planes del grupo.', 'Anoto lo de {name} y cierro por hoy. Buen día a todos.']
};

/* El grupo sigue aunque Fede deje en visto. */
const WHATSAPP_GROUP_SILENT_FOLLOWUP = [
  'Bueno, después vemos, nadie se apura 😂',
  'Fede va a contestar cuando pueda, tranquilo.',
  'Seguimos igual, el plan no se cae por un silencio 😂',
  'Después le pasamos el resumen, igual se enteró de todo leyendo 😅'
];

