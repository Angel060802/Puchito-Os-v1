export type EnvelopeTheme = 'morado' | 'negro' | 'vino' | 'rosado';

export interface PreloadedLetter {
  id: string;
  label: string;
  body: string;
  signature?: string;
}

export interface PreloadedEnvelope {
  id: string;
  number: number;
  title: string;
  description: string;
  theme: EnvelopeTheme;
  sealSymbol: string;
  letters: PreloadedLetter[];
}

export type CouponCategoryId =
  | 'tu_mandas'
  | 'privados'
  | 'masajes'
  | 'citas'
  | 'gaming'
  | 'especial';

export interface CouponCategoryMeta {
  id: CouponCategoryId;
  title: string;
  subtitle: string;
}

export interface DigitalCoupon {
  id: string;
  title: string;
  description: string;
  accent: EnvelopeTheme;
  category: CouponCategoryId;
  isSpecial?: boolean;
  isIntimate?: boolean;
  requiresSafeWord?: boolean;
  claimMessage?: string;
}

export const PRELOADED_ENVELOPES: PreloadedEnvelope[] = [
  {
    id: 'triste',
    number: 1,
    title: 'Ábrelo cuando estés triste',
    description: 'Para los días pesados en los que solo hace falta un abrazo.',
    theme: 'vino',
    sealSymbol: '♥',
    letters: [
      {
        id: 'triste_1',
        label: 'Carta 1',
        body: `Mi puchito:

Ojalá pudiera estar contigo ahorita, abrazarte un ratito y hacerte sentir que no tienes que poder con todo siempre.

Sé que hay días en los que ni tú mismo sabes explicar qué tienes, y está bien. No tienes que encontrar las palabras perfectas ni fingir que todo está bien.

Quiero que sepas que eres importante para mí, incluso en esos días en los que no te sientes tan bien contigo mismo.

No eres menos por tener días malos, por equivocarte o por sentirte cansado.

Te quiero muchísimo, puchito. Y aunque hoy no sea un día bonito, espero que esta cartita te recuerde que hay alguien que te quiere y piensa en ti.

Con mucho amor. ❤️`,
      },
      {
        id: 'triste_2',
        label: 'Carta 2',
        body: `Hola, mi niño.

Vengo a recordarte algo: no todo está perdido solamente porque hoy las cosas no salieron como querías.

Respira tantito. Descansa. Come algo rico si no has comido y deja de exigirte tanto por un momento.

No tienes que resolver toda tu vida hoy, JAJAJA.

Estoy orgullosa de ti por seguir intentando, incluso cuando las cosas se ponen difíciles.

Te mando un abrazo enorme. De esos que duran muchísimo y que no necesitas pedir.

Te amo, puchito.`,
      },
    ],
  },
  {
    id: 'extranes',
    number: 2,
    title: 'Ábrelo cuando me extrañes',
    description: 'Palabras guardadas para acortar cualquier distancia.',
    theme: 'rosado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'extranes_1',
        label: 'Carta 1',
        body: `¿Me extrañas, mi puchito? JAJAJA.

Pues qué te digo, yo también te extraño.

Si pudiera, ahorita estaría contigo, molestándote, abrazándote y probablemente interrumpiéndote cuando estés haciendo algo.

Pero mientras podemos estar juntos, quiero que recuerdes que aunque no estemos en el mismo lugar, sigues teniendo un espacio muy especial en mi vida.

Espero que pronto podamos darnos ese abrazo que hace falta.

Te quiero muchísimo. ❤️`,
      },
      {
        id: 'extranes_2',
        label: 'Carta 2',
        body: `Ojalá pudiera aparecer mágicamente ahí donde estás.

No para hacer algo extraordinario, sino para estar contigo. Platicar de cualquier tontería, reírnos, hacer algo juntos o simplemente acompañarnos.

A veces los momentos más bonitos son esos en los que no hacemos absolutamente nada especial.

Y yo quiero muchos más de esos contigo.

Así que considérate abrazado por mí, aunque sea a distancia.

Te amo, mi niño.`,
      },
    ],
  },
  {
    id: 'mal_dia',
    number: 3,
    title: 'Ábrelo cuando tengas un mal día',
    description: 'Un respiro para soltar el estrés antes de dormir.',
    theme: 'negro',
    sealSymbol: '♥',
    letters: [
      {
        id: 'mal_dia_1',
        label: 'Carta 1',
        body: `Mi amor:

No sé cómo estuvo tu día ni qué cosas te pasaron, pero quiero que sepas que no tienes que llevarte todo el estrés hasta la noche.

Ya hiciste lo que pudiste con lo que tenías hoy.

No permitas que un día complicado te haga olvidar todo lo que has logrado.

Date un respiro. Mañana será otra oportunidad.

Y por favor, no te olvides de ti por estar intentando cumplir con todo lo demás.

Te quiero mucho, puchito.`,
      },
      {
        id: 'mal_dia_2',
        label: 'Carta 2',
        body: `A ver, señor, primero que nada: deje de pelearse con el mundo por cinco minutos. JAJAJA.

Segundo, respire.

Tercero, recuerde que no tiene que solucionar absolutamente todo en un solo día.

Sé que a veces te preocupas mucho por las cosas y quieres que todo salga bien, pero también mereces descansar.

Hoy te toca ser un poquito más amable contigo mismo.

Te mando muchos besitos. ❤️`,
      },
    ],
  },
  {
    id: 'dudes',
    number: 4,
    title: 'Ábrelo cuando dudes de ti',
    description: 'Para recordarte todo lo que vales sin medir logros.',
    theme: 'morado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'dudes_1',
        label: 'Carta 1',
        body: `Quiero que recuerdes que eres mucho más que tus errores, tus pendientes o las cosas que todavía no consigues.

No tienes que tener toda tu vida resuelta para sentirte orgulloso de ti.

Tienes capacidades, ideas y muchas cosas buenas que quizá a veces tú mismo no alcanzas a ver.

No te compares tanto con los demás. Cada persona lleva su propio proceso.

Yo espero que algún día puedas verte con un poquito del cariño con el que yo te veo.

Confía más en ti, mi puchito.`,
      },
      {
        id: 'dudes_2',
        label: 'Carta 2',
        body: `Por si hoy se te olvidó:

Sí eres capaz.

Sí puedes aprender cosas nuevas.

Sí puedes mejorar.

Sí puedes equivocarte y volver a intentarlo.

Y sí, también puedes descansar sin sentir que estás perdiendo el tiempo.

No necesitas demostrarle constantemente a todo el mundo cuánto vales.

Tu valor no depende de cuánto dinero tienes, cuánto produces o cuántas cosas consigues.

Te quiero por quien eres, no por una lista de logros.`,
      },
    ],
  },
  {
    id: 'cuanto_te_amo',
    number: 5,
    title: 'Ábrelo cuando quieras recordar cuánto te amo',
    description: 'Lo bonito que está en los pequeños detalles diarios.',
    theme: 'vino',
    sealSymbol: '♥',
    letters: [
      {
        id: 'cuanto_te_amo_1',
        label: 'Carta 1',
        body: `Mi puchito:

No quería dejar pasar la oportunidad de recordarte cuánto te quiero.

Me gusta tenerte en mi vida, saber de ti, compartir momentos contigo y encontrar pequeñas razones para pensar en ti durante el día.

Me gusta que seas parte de mis planes y que existan tantas cosas que todavía podemos vivir juntos.

No necesito una ocasión especial para decirte que eres alguien muy importante para mí.

Te amo muchísimo, mi niño. ❤️`,
      },
      {
        id: 'cuanto_te_amo_2',
        label: 'Carta 2',
        body: `Si alguna vez te preguntas cuánto te quiero, piensa en todas esas pequeñas veces en las que quiero contarte algo, mandarte una tontería, preguntarte cómo estás o simplemente saber de ti.

Porque muchas veces el amor también está en esas cosas sencillas.

En acordarme de ti, en querer compartir mis días contigo y en imaginar momentos que todavía no vivimos.

Y sí, también en molestarte, porque eso viene incluido en el paquete. JAJAJA.

Te amo, puchito.`,
      },
    ],
  },
  {
    id: 'cansado',
    number: 6,
    title: 'Ábrelo cuando estés muy cansado',
    description: 'Permiso oficial para bajar el ritmo y descansar.',
    theme: 'negro',
    sealSymbol: '♥',
    letters: [
      {
        id: 'cansado_1',
        label: 'Carta 1',
        body: `Mi niño, descansa.

No tienes que ganarte el derecho a descansar haciendo mil cosas antes.

A veces simplemente necesitas detenerte, dormir bien y dejar que tu cabeza descanse.

No eres una máquina y no tienes que funcionar al cien por ciento todos los días.

Ojalá hoy puedas regalarte un ratito de tranquilidad.

Te quiero mucho y espero que mañana despiertes sintiéndote mejor.`,
      },
      {
        id: 'cansado_2',
        label: 'Carta 2',
        body: `Imagínate que estoy ahí y te digo:

Ya, puchito, suelta todo tantito.

Deja el celular, deja los pendientes y descansa.

El mundo puede esperar unas horas, JAJAJA.

Quiero que también cuides de ti, porque no todo en la vida debe ser trabajo, responsabilidades y preocupaciones.

Te mando un abrazo y un besito en la frente.`,
      },
    ],
  },
  {
    id: 'feliz',
    number: 7,
    title: 'Ábrelo cuando estés feliz',
    description: 'Para celebrar contigo esos momentos que te hacen sonreír.',
    theme: 'rosado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'feliz_1',
        label: 'Carta 1',
        body: `¡AAAAH! ¿Estás feliz? Me encanta.

Quiero que disfrutes muchísimo ese momento, que te rías, que celebres y que no minimices las cosas bonitas que te pasan.

Me gusta imaginarte contento y saber que estás viviendo algo que te hace bien.

Ojalá tengas muchísimos días así.

Y si puedes, luego me cuentas todo, porque obviamente quiero enterarme de los chismes y detalles. JAJAJA.

Te amo. ❤️`,
      },
      {
        id: 'feliz_2',
        label: 'Carta 2',
        body: `Quiero que guardes este momento en tu memoria.

No todo tiene que ser perfecto para que la vida tenga cosas bonitas.

Disfruta lo que estás consiguiendo, las personas que te quieren y las pequeñas cosas que te hacen sonreír.

Y recuerda que me encanta verte feliz.`,
      },
    ],
  },
  {
    id: 'estresado',
    number: 8,
    title: 'Ábrelo cuando estés estresado',
    description: 'Una pausa tranquila para ir una cosa a la vez.',
    theme: 'morado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'estresado_1',
        label: 'Carta 1',
        body: `Puchito:

Sé que a veces tienes tantas cosas en la cabeza que parece que no hay espacio para nada más.

Pero quiero recordarte que no tienes que resolver todo al mismo tiempo.

Ve una cosa a la vez.

Lo que no puedas solucionar hoy puede esperar.

Y lo que sí puedas hacer, hazlo con calma.

No te castigues por no poder controlar todas las situaciones.

Ojalá pudiera quitarte un poquito de ese estrés con un abrazo.

Te quiero muchísimo.`,
      },
      {
        id: 'estresado_2',
        label: 'Carta 2',
        body: `Respira conmigo un ratito.

Inhala lentamente.

Sostén el aire un momento.

Exhala despacio.

Otra vez.

No tienes que pensar en todos tus problemas durante este minuto.

Solo estás aquí, respirando, y eso también importa.

Te mando un abrazo enorme, mi amor.`,
      },
    ],
  },
  {
    id: 'no_dormir',
    number: 9,
    title: 'Ábrelo cuando no puedas dormir',
    description: 'Un mensaje de buenas noches para desvelados.',
    theme: 'negro',
    sealSymbol: '♥',
    letters: [
      {
        id: 'no_dormir_1',
        label: 'Carta 1',
        body: `Hola, desvelado. JAJAJA.

¿Qué haces despierto a estas horas, puchito?

Bueno, ya que estás aquí, quiero aprovechar para recordarte que espero que estés teniendo días bonitos y que estés cuidándote mucho.

Deja de darle tantas vueltas a las cosas por esta noche.

Mañana podrás pensar en todo con la cabeza más descansada.

Por ahora, intenta dormir.

Te mando un besito de buenas noches. ❤️`,
      },
      {
        id: 'no_dormir_2',
        label: 'Carta 2',
        body: `Imagínate que te estoy dando un abrazo mientras te digo que ya es hora de dormir.

No necesitas resolver el futuro antes de cerrar los ojos.

Por hoy ya fue suficiente.

Descansa, mi niño.

Ojalá sueñes bonito.`,
      },
    ],
  },
  {
    id: 'reirte',
    number: 10,
    title: 'Ábrelo cuando necesites reírte',
    description: 'Para cambiar esa cara de señor con tres mensualidades.',
    theme: 'rosado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'reirte_1',
        label: 'Carta 1',
        body: `JAJAJAJA, a ver, puchito.

No sé qué pasó, pero te ordeno que dejes de poner esa cara de señor que debe tres mensualidades.

Ya, fuera de bromas, espero haberte sacado aunque sea una sonrisita.

Te quiero mucho, aunque a veces seas un caso especial.

Atentamente: la persona que tiene el privilegio de molestarte. ❤️`,
      },
      {
        id: 'reirte_2',
        label: 'Carta 2',
        body: `Recordatorio importante:

1. Eres guapo.
2. Eres inteligente.
3. Eres importante.
4. Tienes una novia que te quiere muchísimo.
5. Y aun así, probablemente sigues sin saber dónde dejaste algo que tenías en la mano hace dos minutos.

JAJAJAJA.

Te amo, mensito.`,
      },
    ],
  },
  {
    id: 'orgulloso',
    number: 11,
    title: 'Ábrelo cuando estés orgulloso de ti',
    description: 'Porque cada avance tuyo merece celebrarse en grande.',
    theme: 'morado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'orgulloso_1',
        label: 'Carta 1',
        body: `Quiero que te permitas reconocer lo que has conseguido.

No tienes que esperar a alcanzar una meta enorme para sentir orgullo.

También cuentan los pequeños avances, las decisiones difíciles y las veces que hiciste algo aunque te diera miedo.

Espero que nunca pierdas las ganas de crecer y aprender.

Y espero que también disfrutes el camino.

Estoy muy feliz de que puedas vivir momentos de los que te sientas orgulloso.`,
      },
      {
        id: 'orgulloso_2',
        label: 'Carta 2',
        body: `Hoy quiero que te felicites tú mismo.

Por lo que hiciste, por lo que aprendiste y por todo lo que has intentado.

A veces somos nuestros críticos más duros y olvidamos reconocer nuestros propios esfuerzos.

Así que hoy no te quites mérito.

Disfruta tu logro, mi puchito. Te lo mereces.`,
      },
    ],
  },
  {
    id: 'que_veo',
    number: 12,
    title: 'Ábrelo cuando quieras saber qué veo en ti',
    description: 'Las cosas bonitas que hacen que seas tú.',
    theme: 'vino',
    sealSymbol: '♥',
    letters: [
      {
        id: 'que_veo_1',
        label: 'Carta 1',
        body: `Veo a una persona con muchas posibilidades.

Alguien que puede aprender, mejorar, construir cosas y sorprenderse de todo lo que es capaz de hacer.

Veo a alguien que tiene sueños, ideas y una vida que todavía tiene muchísimo por delante.

También veo a alguien que no necesita ser perfecto para merecer cariño.

Y espero que nunca olvides eso.`,
      },
      {
        id: 'que_veo_2',
        label: 'Carta 2',
        body: `Hay cosas tuyas que quizá tú consideras normales, pero que para mí tienen un valor especial.

Tu manera de ser, tus ocurrencias, tus gustos, tus ideas y esos pequeños detalles que hacen que seas tú.

No quiero que sientas que tienes que convertirte en alguien diferente para merecer amor.

Me gusta que seas tú.`,
      },
    ],
  },
  {
    id: 'futuro',
    number: 13,
    title: 'Ábrelo cuando quieras pensar en nuestro futuro',
    description: 'Todo lo que todavía nos falta conocer y vivir.',
    theme: 'morado',
    sealSymbol: '♥',
    letters: [
      {
        id: 'futuro_1',
        label: 'Carta 1',
        body: `Me gusta pensar en todas las cosas que todavía nos faltan por vivir.

Los lugares que podemos conocer, las fotografías que todavía no tomamos, las comidas que nos faltan por probar y todas esas experiencias que todavía no imaginamos.

No sé exactamente cómo será el futuro, pero me emociona pensar que todavía tenemos muchas oportunidades de crear momentos bonitos.

Quiero seguir construyendo recuerdos contigo.`,
      },
      {
        id: 'futuro_2',
        label: 'Carta 2',
        body: `Ojalá algún día podamos mirar atrás y reírnos de todas las cosas que hoy nos preocupan.

Ojalá tengamos muchas historias que contar, lugares favoritos, fotografías y anécdotas que solamente nosotros entendamos.

No quiero que todo se trate de llegar a algún lugar.

También quiero disfrutar cada pasito que demos.`,
      },
    ],
  },
  {
    id: 'dia_dificil',
    number: 14,
    title: 'Ábrelo cuando tengamos un día difícil',
    description: 'Para volver a escucharnos con cariño y calma.',
    theme: 'vino',
    sealSymbol: '♥',
    letters: [
      {
        id: 'dia_dificil_1',
        label: 'Carta 1',
        body: `Mi amor:

Quiero que recordemos que somos dos personas que también están aprendiendo.

No siempre vamos a pensar igual ni tendremos el mejor día.

Pero me gustaría que nunca olvidemos la importancia de escucharnos, hablarnos con cariño y tratar de entendernos.

No quiero que las cosas difíciles nos hagan olvidar que también podemos construir momentos bonitos.

Te quiero y deseo que siempre podamos encontrar maneras sanas de entendernos.`,
      },
      {
        id: 'dia_dificil_2',
        label: 'Carta 2',
        body: `Si hoy las cosas no salieron como esperábamos, no significa que todo lo bonito desapareció.

Podemos detenernos, pensar, hablar cuando estemos tranquilos y aprender de lo que pasó.

Quiero que exista confianza para decir lo que sentimos y espacio para escucharnos.

También merecemos una relación en la que ambos podamos sentirnos queridos, respetados y tranquilos.

Te quiero, puchito.`,
      },
    ],
  },
];

export const COUPON_CATEGORIES: CouponCategoryMeta[] = [
  {
    id: 'tu_mandas',
    title: 'TÚ MANDAS 😈',
    subtitle: 'Experiencias donde tú marcas el ritmo, siempre dentro de nuestros acuerdos.',
  },
  {
    id: 'privados',
    title: 'PRIVADOS Y TRAVIESOS 🔥',
    subtitle: 'Momentos a solas, sin distracciones y con complicidad.',
  },
  {
    id: 'masajes',
    title: 'MASAJES Y CONSENTIR',
    subtitle: 'Para relajarte, desconectar y dejarte consentir sin prisas.',
  },
  {
    id: 'citas',
    title: 'CITAS Y EXPERIENCIAS',
    subtitle: 'Planes pensados para salir de la rutina y pasarla bien juntos.',
  },
  {
    id: 'gaming',
    title: 'VIDEOJUEGOS Y DIVERSIÓN',
    subtitle: 'Partidas, retos divertidos y noches de juego para los dos.',
  },
];

export const SPECIAL_COUPON: DigitalCoupon = {
  id: 'sin_reglas_acuerdos',
  title: 'EL CUPÓN SIN REGLAS (PERO CON ACUERDOS)',
  description:
    'Puedes proponer cualquier experiencia, capricho, fantasía, cita o actividad que te gustaría compartir conmigo. La idea es sorprendernos y salir de la rutina.',
  accent: 'morado',
  category: 'especial',
  isSpecial: true,
  isIntimate: true,
  claimMessage: 'Propuesta lista. Cuando ambos estemos de acuerdo, la hacemos realidad.',
};

export const DIGITAL_COUPONS: DigitalCoupon[] = [
  // TÚ MANDAS 😈 (8 nuevos)
  {
    id: 'hoy_control',
    title: 'HOY TIENES EL CONTROL',
    description: 'Tú decides qué hacemos y cómo empieza la noche.',
    accent: 'morado',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Anotado: esta vez tú diriges la noche.',
  },
  {
    id: 'modo_amarrado',
    title: 'MODO AMARRADO',
    description:
      'Vale por una experiencia de ataduras suaves, previamente acordada, con palabra de seguridad y libertad para detenernos cuando cualquiera quiera.',
    accent: 'vino',
    category: 'tu_mandas',
    isIntimate: true,
    requiresSafeWord: true,
    claimMessage: 'Primero definimos nuestra palabra de seguridad y límites, luego disfrutamos.',
  },
  {
    id: 'no_pongo_peros',
    title: 'HOY NO PONGO PEROS',
    description: 'Tú eliges una experiencia y yo me dejo llevar, siempre dentro de nuestros límites.',
    accent: 'morado',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Trato hecho. Tú propones dentro de nuestros acuerdos.',
  },
  {
    id: 'fantasia_pendiente',
    title: 'TU FANTASÍA PENDIENTE',
    description: 'Cuéntame algo que siempre hayas querido probar y exploremos juntos la posibilidad.',
    accent: 'vino',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Me da curiosidad escucharla. La platicamos con toda confianza.',
  },
  {
    id: 'pideme_lo_que_quieras',
    title: 'PÍDEME LO QUE QUIERAS',
    description: 'Vale por una petición especial que ambos disfrutemos.',
    accent: 'negro',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Petición recibida. Ahora me toca cumplirla contigo.',
  },
  {
    id: 'todo_tuyo',
    title: 'ESTA NOCHE SOY TODO TUYO',
    description: 'Una noche dedicada a complacernos mutuamente.',
    accent: 'vino',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Todo tuyo esta noche. Prepara tus ganas.',
  },
  {
    id: 'pones_reglas',
    title: 'TÚ PONES LAS REGLAS',
    description: 'Tú planeas una experiencia especial para los dos.',
    accent: 'morado',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Me apunto al plan que tú armes para los dos.',
  },
  {
    id: 'sin_timidez',
    title: 'UNA NOCHE SIN TIMIDEZ',
    description: 'Nos animamos a experimentar algo nuevo que ambos queramos.',
    accent: 'rosado',
    category: 'tu_mandas',
    isIntimate: true,
    claimMessage: 'Sin pena y con toda la confianza entre los dos.',
  },

  // PRIVADOS Y TRAVIESOS 🔥 (6 nuevos + 2 previos)
  {
    id: 'sin_interrupciones',
    title: 'SIN INTERRUPCIONES',
    description: 'Una noche para nosotros, sin celulares ni distracciones.',
    accent: 'negro',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Celulares en modo avión. Solo tú y yo.',
  },
  {
    id: 'repetimos',
    title: 'REPETIMOS SI TE GUSTÓ',
    description: 'Puedes reclamar otra edición de tu experiencia favorita.',
    accent: 'vino',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Segunda vuelta oficial confirmada.',
  },
  {
    id: 'tomo_iniciativa',
    title: 'HOY TOMO LA INICIATIVA',
    description: 'Yo preparo una sorpresa íntima para ti.',
    accent: 'morado',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Déjamelo a mí. Yo me encargo de todo.',
  },
  {
    id: 'vale_fantasia',
    title: 'VALE POR UNA FANTASÍA',
    description: 'Tú propones y decidimos juntos cómo hacerla realidad.',
    accent: 'vino',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Me encanta la idea. La diseñamos juntos.',
  },
  {
    id: 'eliges_empieza',
    title: 'TÚ ELIGES CÓMO EMPIEZA',
    description: 'Yo preparo el ambiente y tú decides el rumbo.',
    accent: 'rosado',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Ambiente listo. Ahora tú das el primer paso.',
  },
  {
    id: 'sorpresa_llave',
    title: 'UNA SORPRESA BAJO LLAVE',
    description: 'Una experiencia privada que no te voy a revelar antes.',
    accent: 'negro',
    category: 'privados',
    isIntimate: true,
    claimMessage: 'Sin spoilers. Solo prepárate para la sorpresa.',
  },
  {
    id: 'besitos',
    title: 'Vale por muchos besitos',
    description: 'Un cupón divertido para cobrar cuando quieras.',
    accent: 'rosado',
    category: 'privados',
    claimMessage: 'Cobrable de inmediato y sin intereses.',
  },
  {
    id: 'sorpresa',
    title: 'Vale por una sorpresa',
    description: 'Un regalo que se revelará cuando yo decida.',
    accent: 'rosado',
    category: 'privados',
    claimMessage: 'Guardado. Ya estoy pensando cómo sorprenderte.',
  },

  // MASAJES Y CONSENTIR (3 nuevos + 1 previo)
  {
    id: 'sesion_masaje',
    title: 'SESIÓN DE MASAJE',
    description: 'Aceites, música y todo el tiempo para consentirte.',
    accent: 'morado',
    category: 'masajes',
    claimMessage: 'Manos a la obra. Tú solo relájate.',
  },
  {
    id: 'eres_consentido',
    title: 'HOY TÚ ERES EL CONSENTIDO',
    description: 'Una sesión especial donde tú no tienes que preocuparte por nada.',
    accent: 'vino',
    category: 'masajes',
    claimMessage: 'Hoy te toca disfrutar mientras yo te consiento.',
  },
  {
    id: 'masaje_sin_prisas',
    title: 'MASAJE SIN PRISAS',
    description: 'Un masaje relajante con todo el tiempo del mundo.',
    accent: 'negro',
    category: 'masajes',
    claimMessage: 'Sin reloj y sin prisas, como te mereces.',
  },
  {
    id: 'abrazo',
    title: 'Vale por un abrazo',
    description: 'Cupón digital que puedes canjear cuando quieras.',
    accent: 'vino',
    category: 'masajes',
    claimMessage: 'Abrazo largo reservado especialmente para ti.',
  },

  // CITAS Y EXPERIENCIAS (4 nuevos + 3 previos)
  {
    id: 'cita_privada',
    title: 'UNA CITA PRIVADA',
    description: 'Una experiencia preparada especialmente para nosotros.',
    accent: 'vino',
    category: 'citas',
    claimMessage: 'Reservando momento privado para los dos.',
  },
  {
    id: 'eliges_plan',
    title: 'TÚ ELIGES EL PLAN',
    description: 'Tú decides qué hacemos y yo me encargo de acompañarte.',
    accent: 'morado',
    category: 'citas',
    claimMessage: 'Tú mandas el plan y yo voy contigo.',
  },
  {
    id: 'noche_diferente',
    title: 'UNA NOCHE DIFERENTE',
    description: 'Vale por salir de la rutina y hacer algo que no hacemos normalmente.',
    accent: 'negro',
    category: 'citas',
    claimMessage: 'Fuera rutina. Vamos por algo distinto.',
  },
  {
    id: 'escapadita',
    title: 'UNA ESCAPADITA',
    description: 'Una experiencia especial fuera de casa, cuando podamos organizarla.',
    accent: 'rosado',
    category: 'citas',
    claimMessage: 'Anotada esa escapadita para planearla juntos.',
  },
  {
    id: 'cita',
    title: 'Vale por una cita',
    description: 'Una salida juntos que podamos planear.',
    accent: 'morado',
    category: 'citas',
    claimMessage: 'Anotada nuestra próxima cita.',
  },
  {
    id: 'comida',
    title: 'Vale por una comida favorita',
    description: 'Una comida elegida por ti.',
    accent: 'negro',
    category: 'citas',
    claimMessage: 'Tú eliges el antojo y lo disfrutamos juntos.',
  },
  {
    id: 'sin_prisas',
    title: 'Vale por un día sin prisas',
    description: 'Tiempo para disfrutar juntos sin presión.',
    accent: 'vino',
    category: 'citas',
    claimMessage: 'Un día completo para bajar el ritmo juntos.',
  },

  // VIDEOJUEGOS Y DIVERSIÓN (3 nuevos + 2 previos)
  {
    id: 'noche_roblox_gta',
    title: 'NOCHE DE ROBLOX O GTA',
    description: 'Una noche de videojuegos juntos, sin interrupciones.',
    accent: 'morado',
    category: 'gaming',
    claimMessage: 'Prepara los controles. Se arma la partida.',
  },
  {
    id: 'eliges_juego',
    title: 'HOY TÚ ELIGES EL JUEGO',
    description: 'Tú decides qué jugamos y cómo pasamos el rato.',
    accent: 'negro',
    category: 'gaming',
    claimMessage: 'Sin quejas: tú eliges el juego hoy.',
  },
  {
    id: 'reto_gaming',
    title: 'RETO DE GAMING',
    description: 'Organizamos un reto y quien pierda tendrá que cumplir una penitencia divertida que ambos aceptemos.',
    accent: 'vino',
    category: 'gaming',
    claimMessage: 'Acepto el reto. A ver quién cumple la penitencia.',
  },
  {
    id: 'videojuegos',
    title: 'Vale por una tarde de videojuegos juntos',
    description: 'Una sesión para jugar y pasar tiempo juntos.',
    accent: 'morado',
    category: 'gaming',
    claimMessage: 'Tarde gamer juntos apartada.',
  },
  {
    id: 'peliculas',
    title: 'Vale por una noche de películas',
    description: 'Elegir algo para ver juntos.',
    accent: 'negro',
    category: 'gaming',
    claimMessage: 'Tú eliges la peli y yo llevo las botanas.',
  },
];

export const ALL_COUPONS_WITH_SPECIAL: DigitalCoupon[] = [SPECIAL_COUPON, ...DIGITAL_COUPONS];

export const SUBTLE_WHISPERS: string[] = [
  'Solo pasaba a recordarte que eres muy importante para mí.',
  'Si hoy te sientes cansado, hay un sobre esperando para ti.',
  'No tienes que poder con todo hoy, mi puchito.',
  'Aquí tienes 28 cartitas listas para cuando quieras leerme.',
  'Te quiero muchísimo, incluso en los días normales.',
];

export interface FlattenedLetter {
  envelope: PreloadedEnvelope;
  letter: PreloadedLetter;
  letterIndex: number;
}

export const ALL_LETTERS: FlattenedLetter[] = PRELOADED_ENVELOPES.flatMap((envelope) =>
  envelope.letters.map((letter, letterIndex) => ({
    envelope,
    letter,
    letterIndex,
  }))
);
