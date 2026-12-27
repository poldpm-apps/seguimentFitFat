/**
 * 40_Mod_Seguiment.gs — MÒDUL · Seguiment físic setmanal
 *
 * EL FORAT QUE TAPA, i és l'única raó per la qual això existeix: un xat no pot
 * obrir conversa sol. El control setmanal depenia de recordar-se'n. Aquí no:
 * el dia que toca —diumenge— el sistema pica a les sis del matí, i el control
 * es queda pendent —al dia i a l'inici— fins que el despatxes.
 *
 * QUÈ HI HA AQUÍ I QUÈ NO.
 * Aquest fitxer va a un repositori PÚBLIC. Per tant aquí hi ha només el que és
 * genèric: les regles d'interpretació i els seus llindars, que són fisiologia i
 * no dades de ningú. Tot el que és d'en Pol —perfil, objectius, targets, fases,
 * pla d'àpats i suplements— viu al full `SeguimentPla`, que no surt d'aquí.
 * Si algun dia has d'escriure una xifra seva en aquest fitxer, t'has equivocat
 * de lloc.
 *
 * ON ES CALCULA. Les regles són aritmètica sobre unes desenes de files: es
 * calculen AL NAVEGADOR, no aquí. El servidor només serveix l'històric i el
 * pla; el veredicte apareix sense cap viatge. Aquest fitxer en porta una còpia
 * només per a `elDia`, `resumInici` i el context de la IA, que sí que passen
 * pel servidor. La còpia i l'original comparteixen llindars i han de dir el
 * mateix: hi ha una prova que ho comprova.
 */

function MODUL_SEGUIMENT() {
  return {
    id: 'seguiment',
    /* «Seguiment» a seques era massa global i es confonia amb qualsevol altra
       cosa. D'aquí surten el menú, el tauler d'apartats i el títol de les
       notificacions: el nucli agafa el nom del registre, i canviant-lo aquí
       canvia a tot arreu alhora.

       EL FULL SEGUEIX DIENT-SE «Seguiment» i no s'ha de tocar mai: allà hi ha
       l'històric, i canviar-li el nom el deixaria orfe. Igual amb la carpeta
       de fotos del Drive. El que canvia és com se'n diu, no on és. */
    nom: 'Seguiment FitFat',
    icona: 'seguiment',
    ordre: 25,                 // entre nutrició (20) i finances (30): és el cos
    versioEsquema: 1,

    fulls: [
      {
        /* UNA FILA PER CONTROL SETMANAL.
           Les fotos hi són com a identificadors de Drive, mai com a fitxer:
           el que viatja per l'API és una cadena de trenta caràcters, no una
           imatge de tres megues. */
        nom: 'Seguiment',
        columnes: [
          { nom: 'id',              tipus: 'text' },
          { nom: 'data',            tipus: 'data' },
          { nom: 'pes',             tipus: 'num'  },
          { nom: 'cintura',         tipus: 'num'  },
          { nom: 'cintura_valida',  tipus: 'text', valors: ['SI', 'NO'] },
          { nom: 'forca',           tipus: 'num'  },
          { nom: 'trail',           tipus: 'num'  },
          { nom: 'trail_gros',      tipus: 'num'  },
          { nom: 'energia',         tipus: 'text', valors: ['baixa', 'normal', 'alta'] },
          { nom: 'son',             tipus: 'text', valors: ['malament', 'normal', 'bé'] },
          { nom: 'gana',            tipus: 'text', valors: ['poca', 'normal', 'molta'] },
          { nom: 'dieta',           tipus: 'text', valors: ['malament', 'a mitges', 'bé'] },
          { nom: 'foto_frontal',    tipus: 'text' },
          { nom: 'foto_perfil',     tipus: 'text' },
          { nom: 'foto_esquena',    tipus: 'text' },
          { nom: 'notes',           tipus: 'text' },
          { nom: 'creat_el',        tipus: 'iso'  },
          { nom: 'actualitzat_el',  tipus: 'iso'  },
          /* Gravel i rodet junts. Els controls d'abans del 26-12-2026 no en
             tenen: buit vol dir que no es comptava, no que no n'hi hagués. */
          { nom: 'bici',            tipus: 'num'  },
          /* Des del 27-12-2026 van per separat, com a Entrenaments. `bici` és la
             suma i es continua omplint; `trail_gros` ja no l'omple ningú. */
          { nom: 'gravel',          tipus: 'num'  },
          { nom: 'rodet',           tipus: 'num'  }
        ]
      },
      {
        /* EL PLA, EN CLAU I VALOR.
           Aquí hi va tot el que és personal, i per això és un full i no codi.
           També és el que fa que l'1 de setembre no s'hagi de tocar res: la
           fase nova és una fila, no un `if`. */
        nom: 'SeguimentPla',
        columnes: [
          { nom: 'clau',           tipus: 'text' },
          { nom: 'valor',          tipus: 'text' },
          { nom: 'actualitzat_el', tipus: 'iso'  }
        ]
      }
    ],

    accions: {
      /* UN SOL VIATGE PER OBRIR LA PANTALLA.
         Hi va tot: l'històric sencer, el pla i la fase d'avui. Cinquanta-dues
         files l'any; cinc-centes en deu anys. No hi ha cap raó per partir-ho. */
      pantalla: function () {
        return Memoria.recorda('seguiment', 'pantalla', function () {
          return Seguiment.pantalla();
        });
      },

      desa:        function (p) { return Seguiment.desaControl(p); },
      esborraFoto: function (p) { return Seguiment.esborraFoto(p.data, p.angle); },

      /* L'objectiu el canvia ell des de la pantalla, sense obrir el full. */
      desaObjectiu: function (p) { return Seguiment.desaObjectiu(p); },

      /* MIRAR-SE LES FOTOS DE DEBÒ.
         Les fotos no són una galeria: la galeria ja la té al telèfon. Són la
         part del seguiment que la bàscula no diu, i qui les ha de llegir és
         qui pot posar la primera i l'última una sobre l'altra. Costa una
         petició i uns segons, i per això no passa mai sola. */
      analitzaFotos: function (p) { return Seguiment.analitzaFotos(p && p.data); },

      /* La foto puja en una crida a part i sola: és l'única cosa d'aquest
         mòdul que pesa, i barrejar-la amb el control faria lenta una cosa que
         no ho ha de ser. */
      pujaFoto:    function (p) { return Seguiment.pujaFoto(p); },

      /* LA LECTURA DE LA IA, NOMÉS QUAN LA DEMANES.
         El veredicte no passa mai per aquí: surt de les regles i és
         instantani. Això és un extra que gastes tu quan el vols. */
      comenta:     function (p) { return Seguiment.comenta(p.data); }
    },

    /**
     * LA TARGETA DE L'INICI DEIA «PENDENT» AMB EL CONTROL JA FET.
     *
     * La condició era `!toca && !pendent`, i `toca` vol dir «ja ha arribat el
     * dia», no «queda per fer». O sigui que el mateix dia del control, un cop
     * fet, la targeta seguia dient «pendent» en vermell. Amb el control el
     * divendres això durava tres dies cada setmana —divendres, dissabte i
     * diumenge— i era mentida els tres.
     *
     * `pendent` ja porta les dues coses dins (`toca && !fetAquestaSetmana`).
     * Preguntar per `toca` a part era preguntar dues vegades i equivocar-se.
     */
    resumInici: function () {
      var e = Seguiment.estat();
      if (e.pendent) {
        return { etiqueta: 'Control setmanal', valor: 'pendent', urgent: true, accio: 'seguiment' };
      }
      /* «Fa 0 dies» no ho diu ningú. */
      return { etiqueta: 'Control setmanal',
               valor: e.fa === null ? '—' : e.fa === 0 ? 'avui' : 'fa ' + e.fa + ' d',
               urgent: false, accio: 'seguiment' };
    },

    /* AL DIA HI SURT NOMÉS QUAN TOCA.
       Un mòdul que hi surt cada dia dient «res a fer» és soroll: la pàgina del
       dia ja té prou coses. Divendres —o qualsevol dia mentre quedi pendent—
       hi surt reclamant; la resta de dies, calla. */
    elDia: function (data) {
      var e = Seguiment.estat(data);
      if (!e.pendent) return null;
      return {
        titol: 'Control setmanal', urgent: true, accio: 'seguiment',
        coses: [{ text: 'Pesa\'t i mesura\'t', menut: 'matí, en dejú, abans d\'esmorzar' }]
      };
    },

    /* EL PIC DEL MATÍ, que és per això que existeix tot això.
       L'hora és la que és a posta: el que has de fer és pesar-te i mesurar-te
       EN DEJÚ, abans de cafè i abans de moure't. Omplir sis camps ja ho faràs
       quan puguis —el control es queda pendent al dia i a l'inici fins que el
       despatxis—, però la mesura, si te la saltes, ja no la pots recuperar
       fins la setmana que ve.

       PER QUÈ LES SIS I NO LES SET. Perquè a les set ja no hi ets. Amb l'avís
       a les set arribava amb el dia començat —un divendres va picar a les
       7:37, camí de l'escola— i llavors ja no serveix de res: la mesura s'ha
       de fer abans de llevar-se del tot, no quan surts per la porta. A les sis
       el pic arriba abans que et moguis, que és l'únic moment en què encara la
       pots fer.

       PER QUÈ EL DIA NO ÉS UN NÚMERO. Era un 5 —divendres— i el mateix dia
       també estava escrit al full del pla, a `control.dia`. Dues xifres que
       han de dir el mateix mai no és una: quan en Pol va voler passar-ho a
       diumenge, el full hauria dit diumenge i l'avís hauria seguit picant
       divendres sense que res es queixés. Ara el dia el diu el full i prou.

       I EL DIA ÉS DIUMENGE PERQUÈ LA SETMANA S'ACABA EL DIUMENGE. El va triar
       divendres per por dels caps de setmana —un desfasament, un àpat lliure,
       la bàscula el dilluns—, i la realitat va resultar ser una altra: els
       caps de setmana és quan més esport fa. Amb el control el diumenge, la
       xifra tanca la mateixa setmana que tanquen els entrenaments i la revisió
       setmanal. Divendres mesurava una setmana a mig fer.

       Si ja l'has fet, no pica: un avís que arriba tant si toca com si no
       deixa de voler dir res al cap de tres setmanes. */
    avisos: [{
      id: 'control',
      hora: 6,
      dia: function () { return Seguiment.diaDelControl(); },
      mira: function () {
        var e = Seguiment.estat();
        if (e.fetAquestaSetmana) return null;
        return {
          titol: 'Control setmanal: pesa\'t i mesura\'t',
          cos: 'Ara, en dejú i abans d\'esmorzar. Cintura al melic, dret i relaxat, ' +
               'sense estrènyer. Els números els pots apuntar després.',
          url: 'seguiment'
        };
      }
    }],

    resumPeriode: function (desde, fins) { return Seguiment.resumPeriode(desde, fins); },

    /* El control setmanal ja ve per setmanes, i porta l'única cosa que no
       surt de cap altre lloc: com dorms, quina energia tens, quina gana. */
    seriesDiaries: function (desde, fins) { return Seguiment.seriesDiaries(desde, fins); },
    /**
     * El control setmanal que toca i encara no has fet. És una setmana que es
     * perd de la sèrie, i la sèrie és tot el que té valor aquí.
     */
    senyals:      function () { return Seguiment.senyals(); },

    contextIA:    function () { return Seguiment.contextIA(); },

    einesIA: [{
      nom: 'consulta_seguiment',
      descripcio: 'Retorna els controls setmanals de seguiment físic (pes, cintura, ' +
                  'entrenaments i sensacions), del més recent al més antic.',
      esquema: {
        type: 'object',
        properties: {
          quants: { type: 'integer', description: 'Quants controls, del més recent. Per defecte 12.' }
        }
      },
      executa: function (args) { return Seguiment.perALaIA(args && args.quants); }
    }, {
      nom: 'ensenya_la_mesura',
      descripcio: 'ENSENYA la gràfica d\'una mesura del seguiment físic —pes, cintura, ' +
                  'força, trail, gravel o rodet— en un plafó a sobre de la conversa. Fes-la servir ' +
                  'sempre que et demani VEURE o ENSENYAR un gràfic o una evolució: ' +
                  '«ensenya\'m el gràfic del pes», «com va la cintura?», «vull veure ' +
                  'com he anat de pes». Un cop cridada ell ja té el dibuix al davant: ' +
                  'no l\'hi descriguis punt per punt, digues-li com a molt una frase ' +
                  'sobre la forma de la línia.',
      mostra: 'seguiment.mesura',
      esquema: {
        type: 'object',
        properties: {
          quina: { type: 'string',
                   description: 'pes, cintura, forca, trail, gravel o rodet. Si s\'omet, el pes.' }
        }
      },
      executa: function (args) { return Seguiment.mesuraPerAEnsenyar(args); }
    }, {
      /* AQUESTA ÉS LA RAÓ DE SER DEL MÒDUL, DITA AMB LA BOCA.
         El pic de divendres arriba a les sis del matí, en dejú, amb el telèfon
         a la tauleta: escriure sis camps allà és exactament el moment en què no
         ho faràs. Dient «peso 78,4 i cintura 86» ja està. */
      nom: 'apunta_el_control',
      descripcio: 'Apunta el control setmanal de seguiment físic: pes, cintura, sessions ' +
                  'de força, sortides de trail i de gravel, sessions de rodet i com es troba. Fes-la servir quan et digui ' +
                  'qualsevol d\'aquestes coses: «peso 78 i mig», «cintura 86», «aquesta ' +
                  'setmana he fet tres de força i dues de trail», «un dia de rodet», ' +
                  '«vaig baix d\'energia».\n' +
                  'NO CAL QUE HO DIGUI TOT DE COP: el que no diu, no es toca. Si el ' +
                  'control d\'aquell dia ja existeix, s\'hi afegeix el que digui ara i la ' +
                  'resta es queda com estava.\n' +
                  'El pes va en quilos amb decimals («setanta-vuit i mig» és 78.5) i la ' +
                  'cintura en centímetres. NO s\'executa directament: genera una proposta ' +
                  'que en Pol ha de confirmar, amb el botó o dient-ho.',
      escriu: true,
      esquema: {
        type: 'object',
        properties: {
          pes:      { type: 'number', description: 'Quilos, amb decimals' },
          cintura:  { type: 'number', description: 'Centímetres' },
          forca:    { type: 'integer', description: 'Sessions de força de la setmana' },
          trail:    { type: 'integer', description: 'Sortides de trail de la setmana' },
          gravel:   { type: 'integer', description: 'Sortides en bicicleta de la setmana' },
          rodet:    { type: 'integer', description: 'Sessions de rodet (bicicleta interior) de la setmana' },
          energia:  { type: 'string', description: 'baixa, normal o alta' },
          son:      { type: 'string', description: 'malament, normal o bé' },
          gana:     { type: 'string', description: 'poca, normal o molta' },
          notes:    { type: 'string', description: 'El que digui i no càpiga enlloc més' },
          data:     { type: 'string', description: 'Dia del control AAAA-MM-DD. Si s\'omet, avui.' }
        }
      },
      etiqueta: function (a) {
        var q = [];
        if (a.pes !== undefined && a.pes !== null) q.push(a.pes + ' kg');
        if (a.cintura !== undefined && a.cintura !== null) q.push('cintura ' + a.cintura + ' cm');
        if (a.forca !== undefined && a.forca !== null) q.push(a.forca + ' de força');
        if (a.trail !== undefined && a.trail !== null) q.push(a.trail + ' de trail');
        if (a.gravel !== undefined && a.gravel !== null) q.push(a.gravel + ' de gravel');
        if (a.rodet !== undefined && a.rodet !== null) q.push(a.rodet + ' de rodet');
        if (a.energia) q.push('energia ' + a.energia);
        if (a.son) q.push('son ' + a.son);
        if (a.gana) q.push('gana ' + a.gana);
        if (a.notes) q.push('«' + Utils.talla(String(a.notes), 40) + '»');
        return 'Control ' + (a.data ? 'del ' + a.data : 'd\'avui') +
               (q.length ? ': ' + q.join(' · ') : ' (sense cap dada)');
      },
      executa: function (a) { return Seguiment.apuntaPerNom(a); }
    }],

    vista: 'vista_seguiment'
  };
}


var Seguiment = (function () {

  // ------------------------------------------------------------- els llindars
  /* CENTRALITZATS I EN UN SOL LLOC, com demanava el motor de referència.
     Són genèrics: cap d'aquests números diu res de ningú. Els personals
     —l'objectiu, el dia del control— viuen al full `SeguimentPla`. */
  var LLINDAR = {
    perdSana: [0.4, 0.7],   // kg/setmana: la franja bona
    perdRapida: 0.8,        // kg/setmana: per sobre, s'hi perd múscul
    saltImpossible: 3.0,    // kg PER SETMANA amunt o avall: error de tecla o de bàscula
    cinturaIncoherent: 2.5, // cm de baixada amb el pes quiet
    pesEstable: 0.3,        // kg: per sota d'això, el pes «no s'ha mogut»
    forcaMinima: 1,         // sessions/setmana: només s'avisa si no n'hi ha hagut cap
    diesTolerats: [5, 10],  // un control «setmanal» que caigui fora, es normalitza
    represa: 21             // més dies que aquests sense control: es torna a començar
  };

  var CARPETA_FOTOS = 'JEFE · Seguiment físic';

  /* Els estàndards de mesura. Són protocol, no dades d'ningú, i han de sortir
     AL COSTAT del camp: una mesura feta d'una altra manera no és comparable amb
     la d'abans, i llavors tota la sèrie deixa de voler dir res. */
  var COM_ES_MESURA = {
    pes: 'Matí, en dejú, després del lavabo. Si pots, mitjana de 2-3 dies.',
    cintura: 'Matí, en dejú, dret i relaxat. Expiració normal —ni buidar pulmons ' +
             'ni contreure—. Cinta al melic, sense estrènyer.',
    fotos: 'Mateix lloc, mateixa llum, mateixa hora, mateixa roba. Càmera a ' +
           'l\'alçada del melic. Postura relaxada.'
  };

  // ------------------------------------------------------------------ el pla
  function pla() {
    var files = Dades.llegeix('SeguimentPla');
    var m = {};
    files.forEach(function (f) { if (f.clau) m[String(f.clau)] = String(f.valor); });
    return m;
  }

  function num_(v, sino) {
    var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.'));
    return isFinite(n) ? n : (sino === undefined ? null : sino);
  }

  /* LA FASE D'AVUI.
     Al full hi ha files `fase.1.desde`, `fase.1.nom`, `fase.1.kcal`… La que mana
     és l'última que ja ha començat. Afegir-ne una és afegir files, no tocar
     codi: era el requisit explícit de cara a l'1 de setembre. */
  /* EL PLA QUE VENIA DE JEFE HA CADUCAT. Preparava una cosa que ja ha passat i
     la IA encara en parlava. Des d'aquest dia només valen els objectius posats
     des de l'app; els controls d'abans conserven el seu, que era el d'aleshores. */
  var OBJECTIUS_DE_LAPP = '2026-12-21';
  var OBJECTIU_INICIAL = 'millorar l\'estat físic entrenant tant com pugui: menys greix i més múscul';

  function faseDe(plaM, data) {
    var fases = [];
    for (var k in plaM) {
      var m = k.match(/^fase\.(\d+)\.desde$/);
      if (!m) continue;
      var n = m[1];
      fases.push({
        desde: plaM[k],
        nom: plaM['fase.' + n + '.nom'] || (plaM['fase.' + n + '.app'] === 'SI' ? '' : 'Fase ' + n),
        objectiu: plaM['fase.' + n + '.objectiu'] || '',
        numero: Number(n),
        app: plaM['fase.' + n + '.app'] === 'SI',
        /* El resum del pla és d'aquell pla: un objectiu nou no l'arrossega. */
        resum: plaM['fase.' + n + '.app'] === 'SI' ? '' : (plaM['pla.resum'] || ''),
        /* SENSE SESSIONS OBJECTIU. Entrena tot el que pot i s'analitza el que ha
           fet: no hi ha cap «de 3» per complir. Les files velles es queden al full. */
        kcal: num_(plaM['fase.' + n + '.kcal']),
        proteina: num_(plaM['fase.' + n + '.proteina'])
      });
    }
    fases.sort(function (a, b) {
      return a.desde < b.desde ? -1 : a.desde > b.desde ? 1 : a.numero - b.numero;
    });
    var ara = null;
    fases.forEach(function (f) { if (f.desde <= data) ara = f; });
    if (data >= OBJECTIUS_DE_LAPP && !(ara && ara.app)) {
      return { desde: OBJECTIUS_DE_LAPP, nom: '', objectiu: OBJECTIU_INICIAL, resum: '',
               kcal: null, proteina: null, app: false };
    }
    return ara;
  }

  function nomFase_(f) { return [f.nom, f.objectiu].filter(Boolean).join(' — '); }

  /**
   * UN OBJECTIU NOU ÉS UNA FASE NOVA, i no una correcció de la vella: els
   * controls d'abans es van fer buscant una altra cosa i s'han de llegir amb
   * la d'aleshores. Comença amb l'últim control, si és d'aquesta setmana, que
   * és el que té al davant quan el canvia.
   */
  function desaObjectiu(p) {
    var text = Utils.talla(String((p && p.objectiu) || '').replace(/\s+/g, ' ').trim(), 300);
    if (text.length < 3) throw new Error('Escriu quin és el teu objectiu.');

    var avui = Utils.avui(), h = controls(), ultim = h.length ? h[h.length - 1].data : null;
    var desde = ultim && ultim <= avui && diesEntre(ultim, avui) < 7 ? ultim : avui;

    var plaM = pla(), max = 0, n = null;
    for (var k in plaM) {
      var m = k.match(/^fase\.(\d+)\./);
      if (m) max = Math.max(max, Number(m[1]));
    }
    var ara = faseDe(plaM, avui);
    if (ara && ara.app && ara.desde >= desde) { n = ara.numero; desde = ara.desde; }
    if (n === null) n = max + 1;

    /* La data, l'última: si res falla pel mig, no hi ha mitja fase que mani. */
    [['app', 'SI'], ['objectiu', text], ['desde', desde]].forEach(function (par) {
      Dades.desa('SeguimentPla', { clau: 'fase.' + n + '.' + par[0], valor: String(par[1]) }, ['clau']);
    });
    Log.info('seguiment.objectiu', 'Objectiu canviat', { fase: n, desde: desde });
    return { desat: true, fase: faseDe(pla(), avui) };
  }

  // -------------------------------------------------------------- l'històric
  function controls() {
    var files = Dades.llegeix('Seguiment');
    files.sort(function (a, b) { return String(a.data) < String(b.data) ? -1 : 1; });
    return compta_(files.map(function (f) {
      return {
        id: f.id,
        data: String(f.data),
        pes: num_(f.pes),
        cintura: num_(f.cintura),
        cinturaValida: String(f.cintura_valida).toUpperCase() !== 'NO',
        forca: num_(f.forca),
        trail: num_(f.trail),
        gravel: num_(f.gravel),
        rodet: num_(f.rodet),
        bici: num_(f.bici),
        energia: f.energia || '',
        son: f.son || '',
        gana: f.gana || '',
        dieta: f.dieta || '',
        fotos: {
          frontal: f.foto_frontal || '',
          perfil: f.foto_perfil || '',
          esquena: f.foto_esquena || ''
        },
        notes: f.notes || ''
      };
    }));
  }

  /**
   * DE CONTROL A CONTROL, I NO PER SETMANA NATURAL. El control es fa en dejú: el
   * que entrena després aquell mateix dia compta per al següent. Des del dia del
   * control anterior —inclòs— fins al dia abans d'aquest, cap sessió no es perd
   * ni es compta dues vegades, es faci el control el dia que es faci. Si és el
   * primer, o fa massa temps de l'anterior, els set dies d'abans.
   */
  function finestra_(h, i) {
    var cur = h[i].data, prev = i > 0 ? h[i - 1].data : null;
    var dies = prev ? diesEntre(prev, cur) : 0;
    var seguit = dies > 0 && dies <= LLINDAR.represa;
    return { desde: seguit ? prev : mou_(cur, -7), fins: mou_(cur, -1), dies: seguit ? dies : 7, seguit: seguit };
  }
  function mou_(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /**
   * LES SESSIONS, COMPTADES DELS ENTRENAMENTS. Una sortida que arriba tard —el
   * rellotge no s'havia sincronitzat quan va fer el control— s'hi afegeix sola.
   * El que hagi apuntat a mà de més es respecta. Sense res apuntat es queda com
   * estava: buit vol dir «no se sap» i no «zero».
   */
  function compta_(h) {
    if (!h.length || typeof Entrenaments === 'undefined') return h;
    try {
      var totes = Entrenaments.sessions();
      h.forEach(function (c, i) {
        var f = finestra_(h, i);
        var dins = totes.filter(function (s) { return s.data >= f.desde && s.data <= f.fins; });
        if (!dins.length) return;
        ['trail', 'gravel', 'rodet', 'forca'].forEach(function (k) {
          c[k] = Math.max(c[k] || 0, dins.filter(function (s) { return s.mena === k; }).length);
        });
      });
    } catch (err) {
      Log.avis('seguiment.carrega', 'No he pogut llegir els entrenaments: ' + err.message);
    }
    return h;
  }

  // ------------------------------------------------------- ESTAT DEL CONTROL
  /* Quin dia toca i si està fet. El dia el diu el pla (`control.dia`), perquè
     canviar-lo no ha de voler dir tocar codi. */
  /**
   * QUIN DIA TOCA EL CONTROL. Un sol lloc, i és el full del pla.
   *
   * Ho llegeixen dos: aquesta pantalla, per saber si el control d'aquesta
   * setmana està pendent, i l'avís de les sis del matí, per saber si avui ha
   * de picar. Fins ara el segon el portava escrit al codi i podien dir coses
   * diferents sense que res ho digués.
   *
   * Per defecte, diumenge: és quan s'acaba la setmana que compten els
   * entrenaments i la revisió setmanal, i mesurar-se a mitja setmana era
   * tancar un compte que encara corria.
   */
  function diaDelControl() {
    var d = Number(pla()['control.dia']);
    return (d >= 1 && d <= 7) ? d : 7;      // 1 = dilluns … 7 = diumenge
  }

  function estat(data) {
    var avui = data || Utils.avui();
    var diaSetmana = diaDelControl();
    var h = controls();
    var ultim = h.length ? h[h.length - 1] : null;
    var fa = ultim ? diesEntre(ultim.data, avui) : null;

    /* PENDENT vol dir: ja ha arribat el dia de la setmana i encara no hi ha cap
       control d'aquesta setmana. Es queda pendent fins que el facis o fins que
       passi la setmana; no desapareix a mitjanit del divendres. */
    var dilluns = dillunsDe(avui);
    var fetAquestaSetmana = h.some(function (c) { return c.data >= dilluns; });
    var toca = diaDeLaSetmana(avui) >= diaSetmana;

    return {
      avui: avui,
      dia: diaSetmana,
      toca: toca,
      pendent: toca && !fetAquestaSetmana,
      fetAquestaSetmana: fetAquestaSetmana,
      fa: fa,
      ultim: ultim ? ultim.data : null
    };
  }

  function diaDeLaSetmana(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.getDay() === 0 ? 7 : d.getDay();          // 1 = dilluns … 7 = diumenge
  }
  function dillunsDe(iso) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() - (diaDeLaSetmana(iso) - 1));
    return d.toISOString().slice(0, 10);
  }
  function diesEntre(a, b) {
    return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  }

  // ------------------------------------------------------------- LES REGLES
  /* La còpia servidor de la lògica que corre al navegador. Vegeu la capçalera
     del fitxer: les dues han de dir el mateix i hi ha una prova que ho lliga.

     El que s'ha arreglat respecte del motor de referència, i per què:

     1. ES COMPTEN ELS DIES. El motor comparava sempre amb l'entrada anterior
        sense mirar quant de temps havia passat, i l'històric ja porta una
        entrada de 10 dies avaluada amb llindars setmanals. Ara tot es
        normalitza a kg/setmana i, si l'interval se surt de mare, s'avisa en
        comptes de fer veure que és una setmana.
     2. `cintura_valida` ES RESPECTA A TOT ARREU. Al motor només la mirava la
        regla d'incoherència; la de recomposició no, o sigui que una mesura que
        tu havies marcat com a dolenta podia generar igualment un «va bé».
     3. LA CINTURA NO SALTA SETMANES EN SILENCI. Si la referència vàlida és de
        fa més d'una setmana, es diu.
     4. NO ES CLASSIFICA CAP SORTIDA EN LLARGA O CURTA. Es va fer quan només
        feia trail i s'organitzava els caps de setmana; ara compta tot.
     5. ENERGIA I GANA SERVEIXEN PER A ALGUNA COSA. Es demanaven cada setmana i
        cap regla no les mirava.
     6. NO ES PARLA DE «RECOMPOSICIÓ». L'objectiu es va redefinir a posta cap a
        «més magre i en forma»; els missatges deien una cosa que ja no era. */
  function analitza(h, i) {
    var avisos = [];
    var cur = h[i], prev = i > 0 ? h[i - 1] : null;

    if (cur.forca !== null && cur.forca < LLINDAR.forcaMinima) {
      avisos.push({ id: 'poca_forca', nivell: 'info',
        text: 'Cap sessió de força. Sense aquest estímul, part del pes que perdis serà múscul.' });
    }

    if (cur.energia === 'baixa' && prev && prev.energia === 'baixa' &&
        diesEntre(prev.data, cur.data) <= LLINDAR.diesTolerats[1]) {
      avisos.push({ id: 'energia_baixa', nivell: 'avis',
        text: 'Segona setmana seguida amb l\'energia baixa. Amb dèficit i entrenant, això ' +
              'sol voler dir que menges poc els dies que et mous, no que entrenis massa.' });
    }

    if (!prev || cur.pes === null || prev.pes === null) return avisos;

    var dies = diesEntre(prev.data, cur.data);
    var delta = Math.round((cur.pes - prev.pes) * 100) / 100;

    /* HA TORNAT DESPRÉS D'UNA ATURADA. El setembre no és la setmana passada: el
       canvi es diu sencer i amb el temps que ha passat, i no es jutja cap ritme.
       A partir d'aquí es torna a comparar de setmana a setmana. */
    if (dies > LLINDAR.represa) {
      var abansC = cinturaAnterior(h, i);
      var dc = cur.cinturaValida && cur.cintura !== null && abansC && abansC.data === prev.data
        ? Math.round((cur.cintura - abansC.cintura) * 10) / 10 : null;
      avisos.unshift({ id: 'represa', nivell: 'info',
        text: 'Han passat ' + Math.round(dies / 7) + ' setmanes des de l\'últim control: ' + ambSigne_(delta) +
              ' kg' + (dc === null ? '' : ' i ' + ambSigne_(dc) + ' cm de cintura') + ' en tot aquest temps. ' +
              'No és el canvi d\'una setmana i no se\'n pot treure cap ritme. Aquest control és el nou punt de partida.' });
      return avisos;
    }

    if (Math.abs(delta) > LLINDAR.saltImpossible * Math.max(1, dies / 7)) {
      avisos.push({ id: 'salt_impossible', nivell: 'avis',
        text: 'Del control anterior a aquest hi ha ' + ambSigne_(delta) + ' kg en ' + dies +
              (dies === 1 ? ' dia' : ' dies') + '. Un cos no canvia tan de pressa: o la bàscula o la tecla. Reconfirma-ho.' });
      return avisos;                       // amb una dada falsa no s'analitza res més
    }

    /* NORMALITZAT A SETMANA. Si l'interval és raonable es fa la regla de tres;
       si és massa curt o massa llarg, el ritme no vol dir res i es diu. */
    var perdut = Math.round((-delta) * 100) / 100;
    var perSetmana = dies > 0 ? Math.round((perdut * 7 / dies) * 100) / 100 : null;
    var intervalRar = dies < LLINDAR.diesTolerats[0] || dies > LLINDAR.diesTolerats[1];

    // Coherència de la cintura amb el pes
    var ref = cinturaAnterior(h, i);
    if (cur.cinturaValida && cur.cintura !== null && ref) {
      var baixa = Math.round((ref.cintura - cur.cintura) * 10) / 10;
      if (baixa >= LLINDAR.cinturaIncoherent && Math.abs(delta) <= LLINDAR.pesEstable) {
        avisos.push({ id: 'cintura_incoherent', nivell: 'avis',
          text: 'Cintura −' + coma(baixa) + ' cm amb el pes pràcticament igual (' +
                ambSigne_(delta) + ' kg). Això no és greix perdut: ' +
                'un centímetre de greix pesa. Torna-la a mesurar com toca abans de donar-la per bona.' });
      }
      if (ref.dies > 10) {
        avisos.push({ id: 'cintura_vella', nivell: 'info',
          text: 'L\'última cintura bona és de fa ' + ref.dies + ' dies: la comparació ' +
                'no és de setmana a setmana.' });
      }
      // El senyal bo: el pes no baixa i la cintura tampoc puja
      var canvi = Math.round((cur.cintura - ref.cintura) * 10) / 10;
      if (delta >= -LLINDAR.pesEstable && canvi <= 0) {
        avisos.push({ id: 'senyal_bo', nivell: 'be',
          text: 'Pes ' + ambSigne_(delta) + ' kg i cintura ' +
                ambSigne_(canvi) + ' cm. Això és exactament el que vols: ' +
                'la bàscula quieta i la cintura no. Progrés, no estancament.' });
      }
    }

    // El ritme
    if (intervalRar) {
      avisos.push({ id: 'interval_rar', nivell: 'info',
        text: 'Han passat ' + dies + ' dies des de l\'últim control: el ritme per setmana ' +
              'és una estimació, no una mesura.' });
    }
    if (perSetmana !== null && perSetmana > LLINDAR.perdRapida) {
      avisos.push({ id: 'massa_rapid', nivell: 'avis',
        text: '−' + coma(perSetmana) + ' kg per setmana: massa. La franja bona és 0,4-0,7. ' +
              'A aquest ritme part del que se\'n va és múscul. Menja més els dies que entrenes.' });
    } else if (perSetmana !== null &&
               perSetmana >= LLINDAR.perdSana[0] && perSetmana <= LLINDAR.perdSana[1]) {
      avisos.push({ id: 'ritme_bo', nivell: 'be',
        text: '−' + coma(perSetmana) + ' kg per setmana: just a la franja bona.' });
    }

    return avisos;
  }

  /* L'última cintura BONA anterior, i de quan és. Que digui de quan és no és
     un detall: comparar amb una mesura de fa tres setmanes mentre el pes es
     compara amb la d'ara és el que feia el motor de referència sense dir-ho. */
  function cinturaAnterior(h, i) {
    for (var k = i - 1; k >= 0; k--) {
      if (h[k].cinturaValida && h[k].cintura !== null) {
        return { cintura: h[k].cintura, data: h[k].data, dies: diesEntre(h[k].data, h[i].data) };
      }
    }
    return null;
  }

  function coma(n) { return String(Math.abs(n)).replace('.', ','); }
  function ambSigne_(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + coma(n); }

  function veredicte(avisos) {
    if (avisos.some(function (a) { return a.nivell === 'avis'; })) return 'Hi ha coses a corregir';
    if (avisos.some(function (a) { return a.id === 'represa'; })) return 'Nou punt de partida';
    if (avisos.some(function (a) { return a.id === 'senyal_bo'; })) return 'Bona setmana';
    return 'Setmana correcta';
  }

  // -------------------------------------------------- EL QUE HA ENTRENAT
  /**
   * La càrrega que porta cada control, si el mòdul d'entrenaments hi és.
   *
   * PER QUÈ AMB `typeof` I DINS D'UN `try`. Perquè aquí el que mana és el cos:
   * el pes, la cintura i les fotos han de seguir sortint sencers encara que
   * els entrenaments s'apaguin al full `_Moduls`, o encara que el seu full
   * peti. La càrrega és context, i el context que falta no ha de tombar la
   * pantalla que l'anava a fer servir.
   *
   * I ES LLEGEIX UN SOL COP. `Entrenaments.periode` accepta la llista ja
   * llegida justament per això: vuit controls no poden ser vuit lectures del
   * mateix full.
   */
  function carregues_(h) {
    if (typeof Entrenaments === 'undefined') return {};
    try {
      var totes = Entrenaments.sessions();
      if (!totes.length) return {};
      var m = {};
      h.forEach(function (c, i) {
        var f = finestra_(h, i);
        var s = Entrenaments.periode(f.desde, f.fins, totes);
        m[c.data] = s.sessions ? {
          dies: f.dies, seguit: f.seguit,
          sessions: s.sessions, trail: s.trail, gravel: s.gravel, rodet: s.rodet, forca: s.forca,
          esports: s.esports, minuts: s.minuts, kmPeu: s.kmPeu, kmBici: s.kmBici,
          km: s.km, desnivell: s.desnivell, kmEsforc: s.kmEsforc
        } : null;
      });
      return m;
    } catch (err) {
      Log.avis('seguiment.carrega', 'No he pogut llegir els entrenaments: ' + err.message);
      return {};
    }
  }

  /**
   * Les sessions de les últimes setmanes, amb el just per comptar-les: el
   * control nou se n'omple el trail, el gravel, el rodet i la força tot sol.
   */
  function recents_(avui) {
    if (typeof Entrenaments === 'undefined') return [];
    try {
      var desde = Utils.sumaDies(avui, -45);
      return Entrenaments.sessions().filter(function (s) { return s.data >= desde; })
        .map(function (s) { return { data: s.data, mena: s.mena }; });
    } catch (err) { return []; }
  }

  /** La càrrega d'una setmana, dita en una línia. Buida si no n'hi ha. */
  function liniaCarrega_(c) {
    if (!c) return '';
    var t = [coma(c.kmEsforc) + ' km-esforç'];
    t.push(c.sessions + (c.sessions === 1 ? ' sessió' : ' sessions'));
    if (c.minuts) t.push(coma(Math.round(c.minuts / 6) / 10) + ' hores');
    if (c.desnivell) t.push(Math.round(c.desnivell) + ' m D+');
    return t.join(', ') + (c.esports && c.esports.length ? ' (' + c.esports.map(liniaEsport_).join('; ') + ')' : '');
  }

  /** «gravel: 2 sessions, 61 km, 800 m D+, 3,5 hores». Al rodet, els quilòmetres no ho són. */
  function liniaEsport_(e) {
    var t = [e.sessions + (e.sessions === 1 ? ' sessió' : ' sessions')];
    if (e.km) t.push(coma(e.km) + ' km');
    if (e.desnivell) t.push(Math.round(e.desnivell) + ' m D+');
    if (e.minuts) t.push(coma(Math.round(e.minuts / 6) / 10) + ' hores');
    return (e.nom || e.mena) + ': ' + t.join(', ');
  }

  /**
   * El que ha entrenat entre dos controls separats: que no hi hagi control no
   * vol dir que no hagi fet res. Buit si no se sap.
   */
  function entremig_(a, b) {
    if (typeof Entrenaments === 'undefined') return '';
    try {
      var l = Entrenaments.sessions().filter(function (s) { return s.data >= a && s.data < b; });
      if (!l.length) return 'cap entrenament apuntat';
      var per = { trail: 0, gravel: 0, rodet: 0, forca: 0 }, min = 0;
      l.forEach(function (s) {
        if (per[s.mena] !== undefined) per[s.mena]++;
        min += num_(s.minuts, 0);
      });
      return l.length + ' sessions (' + per.trail + ' de trail, ' + per.gravel + ' de gravel, ' + per.rodet +
             ' de rodet, ' + per.forca + ' de força)' + (min ? ', ' + coma(Math.round(min / 6) / 10) + ' hores' : '');
    } catch (err) { return ''; }
  }

  // ------------------------------------------------------------- LA PANTALLA
  function pantalla() {
    var h = controls();
    var plaM = pla();
    var avui = Utils.avui();
    return {
      avui: avui,
      historic: h,
      pla: plaM,
      fase: faseDe(plaM, avui),
      estat: estat(avui),
      llindars: LLINDAR,
      comEsMesura: COM_ES_MESURA,
      /* La càrrega real que porta cada control, per la seva data. Buit si
         encara no hi ha cap entrenament apuntat: la pantalla ho sap gestionar
         i no ha de saber per què. */
      carregues: carregues_(h),
      recents: recents_(avui)
    };
  }

  // -------------------------------------------------------------- ESCRIPTURA
  function desaControl(p) {
    if (!p || !p.data) throw new Error('Cal la data del control.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.data)) throw new Error('La data ha de ser AAAA-MM-DD.');

    var pes = num_(p.pes);
    if (pes !== null && (pes < 30 || pes > 250)) {
      throw new Error('Un pes de ' + p.pes + ' kg no pot ser: revisa-ho.');
    }
    var cintura = num_(p.cintura);
    if (cintura !== null && (cintura < 40 || cintura > 200)) {
      throw new Error('Una cintura de ' + p.cintura + ' cm no pot ser: revisa-ho.');
    }

    var fila = {
      data: p.data,
      pes: pes,
      cintura: cintura,
      cintura_valida: p.cinturaValida === false ? 'NO' : 'SI',
      forca: num_(p.forca, 0),
      trail: num_(p.trail, 0),
      energia: p.energia || '',
      son: p.son || '',
      gana: p.gana || '',
      dieta: p.dieta || '',
      notes: p.notes || ''
    };
    /* Sense dir-ho no s'escriu: buit no és zero, i el que ja hi havia es queda. */
    var gravel = num_(p.gravel), rodet = num_(p.rodet), bici = num_(p.bici);
    if (gravel !== null) fila.gravel = gravel;
    if (rodet !== null) fila.rodet = rodet;
    if (gravel !== null || rodet !== null) fila.bici = (gravel || 0) + (rodet || 0);
    else if (bici !== null) fila.bici = bici;

    /* PER DATA, no per identificador: si tornes a desar el control del mateix
       divendres —perquè t'has equivocat teclejant— corregeix el que hi havia
       en comptes de crear-ne un de bessó. */
    var r = Dades.desa('Seguiment', fila, ['data'], 'seg');
    Log.info('seguiment.desa', 'Control desat', { data: p.data });
    return { desat: true, data: p.data, id: r && r.id ? r.id : null };
  }

  /**
   * ══════════════════════════════════════════════════════════════════════
   * EL CONTROL, DIT A TROSSOS
   * ══════════════════════════════════════════════════════════════════════
   *
   * Ve de la conversa: «peso 78,4», i d'aquí a una estona «i he fet tres de
   * força». Són dues frases i un sol control.
   *
   * PER QUÈ NO CRIDA `desaControl` DIRECTAMENT. Perquè `desaControl` escriu
   * la fila SENCERA: és el que ha de fer, perquè ve del formulari de la
   * pantalla, on hi són tots els camps a la vegada i el que has deixat en
   * blanc l'has deixat en blanc a posta. Dit de paraula és al revés: el que
   * no dius no és un zero, és una cosa de la qual no has parlat. Cridar-lo
   * amb el pes tot sol posaria la cintura a buit i la força a zero, i el
   * control de divendres quedaria mig esborrat per haver dit el pes.
   *
   * Per això aquí es llegeix primer el que ja hi ha d'aquell dia i s'hi
   * escriu a sobre només el que porta. La resta hi torna igual.
   */
  function apuntaPerNom(a) {
    a = a || {};
    var data = Utils.esDataValida(a.data) ? a.data : Utils.avui();

    var jaHiEra = controls().filter(function (c) { return c.data === data; })[0] || null;
    var fila = {
      data: data,
      pes: jaHiEra ? jaHiEra.pes : null,
      cintura: jaHiEra ? jaHiEra.cintura : null,
      cinturaValida: jaHiEra ? jaHiEra.cinturaValida : true,
      forca: jaHiEra ? jaHiEra.forca : 0,
      trail: jaHiEra ? jaHiEra.trail : 0,
      gravel: jaHiEra ? jaHiEra.gravel : null,
      rodet: jaHiEra ? jaHiEra.rodet : null,
      energia: jaHiEra ? jaHiEra.energia : '',
      son: jaHiEra ? jaHiEra.son : '',
      gana: jaHiEra ? jaHiEra.gana : '',
      dieta: jaHiEra ? jaHiEra.dieta : '',
      notes: jaHiEra ? jaHiEra.notes : ''
    };

    var posats = [];
    [['pes', 'pes'], ['cintura', 'cintura'], ['forca', 'força'],
     ['trail', 'trail'], ['gravel', 'gravel'], ['rodet', 'rodet']].forEach(function (par) {
      var v = num_(a[par[0]]);
      if (v === null) return;
      fila[par[0]] = v;
      posats.push(par[1]);
    });
    ['energia', 'son', 'gana', 'dieta'].forEach(function (k) {
      if (!a[k]) return;
      fila[k] = String(a[k]).toLowerCase();
      posats.push(k);
    });

    /* Les notes S'ACUMULEN. Són l'únic camp on el que vas dir dilluns i el que
       dius divendres són dues coses i totes dues valen; substituir-les faria
       que la segona frase esborrés la primera sense avisar. */
    if (a.notes) {
      var nou = String(a.notes).trim();
      fila.notes = fila.notes && fila.notes.indexOf(nou) === -1
        ? fila.notes + '. ' + nou : (fila.notes || nou);
      posats.push('notes');
    }

    if (!posats.length) throw new Error('No m\'has dit cap dada del control.');

    var r = desaControl(fila);
    return {
      desat: true, data: data, posats: posats,
      nou: !jaHiEra,
      control: { pes: fila.pes, cintura: fila.cintura, forca: fila.forca,
                 trail: fila.trail, gravel: fila.gravel, rodet: fila.rodet, energia: fila.energia },
      id: r.id
    };
  }

  // ------------------------------------------------------------------ FOTOS
  /* A DRIVE, I NOMÉS L'IDENTIFICADOR AL FULL.
     Les fotos són el que fa visible el que la bàscula no diu, però també són
     el més personal que hi ha aquí. Van a una carpeta del teu Drive, privada,
     i el full només en guarda l'identificador. Ni el repositori ni cap resposta
     de l'API porten mai la imatge. */
  function carpeta_() {
    var it = DriveApp.getFoldersByName(CARPETA_FOTOS);
    if (it.hasNext()) return it.next();
    var c = DriveApp.createFolder(CARPETA_FOTOS);
    c.setDescription('Fotos del seguiment físic de JEFE. Privada: no la comparteixis.');
    return c;
  }

  function pujaFoto(p) {
    if (!p || !p.data || !p.angle) throw new Error('Cal la data i l\'angle de la foto.');
    if (['frontal', 'perfil', 'esquena'].indexOf(p.angle) === -1) {
      throw new Error('L\'angle ha de ser frontal, perfil o esquena.');
    }
    if (!p.contingut) throw new Error('No hi ha cap imatge.');

    var trossos = String(p.contingut).split(',');
    var dades = trossos.length > 1 ? trossos[1] : trossos[0];
    var mena = (String(p.contingut).match(/^data:([^;]+);/) || [])[1] || 'image/jpeg';
    var nom = p.data + ' · ' + p.angle + (mena === 'image/png' ? '.png' : '.jpg');

    var blob = Utilities.newBlob(Utilities.base64Decode(dades), mena, nom);
    var fitxer = carpeta_().createFile(blob);

    var canvis = {};
    canvis['foto_' + p.angle] = fitxer.getId();
    Dades.desa('Seguiment', mescla_({ data: p.data }, canvis), ['data'], 'seg');

    Log.info('seguiment.foto', 'Foto desada', { data: p.data, angle: p.angle });
    return { id: fitxer.getId(), angle: p.angle, data: p.data };
  }

  /* TREURE UNA FOTO: DESENGANXAR-LA I LLENÇAR-LA A LA PAPERERA.
     Les dues coses juntes, i és a posta. Fer-ne només una deixa les dades
     mentint: desenganxar-la i prou et deixa el fitxer al Drive per sempre
     sense saber de què és, i esborrar-la del Drive i prou et deixa el full
     guardant la referència d'una cosa que ja no hi és —i a l'app hi veuries
     una imatge trencada.

     A LA PAPERERA, NO ESBORRADA. Una foto del cos feta un dia concret no es
     pot tornar a fer, i aquí no s'esborra res de manera definitiva. Al Drive
     hi queda trenta dies i la pots recuperar; passat aquest temps, ho decideix
     Google, no nosaltres.

     Si el fitxer ja no hi és —perquè l'has tret tu del Drive—, no és cap
     error: la referència es neteja igual, que és justament el que calia. */
  function esborraFoto(data, angle) {
    if (['frontal', 'perfil', 'esquena'].indexOf(angle) === -1) {
      throw new Error('L\'angle ha de ser frontal, perfil o esquena.');
    }

    var files = Dades.llegeix('Seguiment', { data: data });
    var id = files.length ? String(files[0]['foto_' + angle] || '') : '';

    var paperera = false;
    if (id) {
      try {
        DriveApp.getFileById(id).setTrashed(true);
        paperera = true;
      } catch (err) {
        Log.avis('seguiment.foto', 'No he pogut llençar el fitxer: ' + err.message);
      }
    }

    var canvis = {};
    canvis['foto_' + angle] = '';
    Dades.desa('Seguiment', mescla_({ data: data }, canvis), ['data'], 'seg');

    Log.info('seguiment.foto', 'Foto treta', { data: data, angle: angle, paperera: paperera });
    return { tret: true, paperera: paperera };
  }

  function mescla_(a, b) {
    var r = {};
    for (var k in a) r[k] = a[k];
    for (var j in b) r[j] = b[j];
    return r;
  }

  // ------------------------------------------------------- LA VEU DEL COACH
  /* NOMÉS QUAN LA DEMANES.
     El veredicte i els avisos surten de les regles i són instantanis. Això és
     un extra: una lectura més fina, que costa una petició i uns segons. Si el
     límit del proveïdor està cremat, la pantalla segueix sencera i només falta
     aquest paràgraf.

     PER QUÈ ABANS CONTESTAVA PITJOR QUE UN XAT QUALSEVOL, que és el que en Pol
     va dir i tenia raó. No era el model: era el que li arribava. Li donàvem
     dos controls —aquest i l'anterior—, cap objectiu de la fase i un sostre de
     noranta paraules. Amb dos punts no hi ha tendència, i sense els objectius
     no pot dir si tres sortides són moltes o poques. Contestava el que es pot
     contestar amb això: una frase educada sobre la setmana.
     Ara li arriba el tram sencer —fins a vuit controls, que són dos mesos—,
     els objectius de la fase i el resum del pla, i té espai per lligar-ho. La
     mateixa petició, el mateix preu, i la diferència és tota d'aquí. */
  function comenta(data) {
    var h = controls();
    var i = -1;
    for (var k = 0; k < h.length; k++) if (h[k].data === data) i = k;
    if (i < 0) throw new Error('No hi ha cap control d\'aquell dia.');

    var plaM = pla();
    var f = faseDe(plaM, h[i].data);
    var avisos = analitza(h, i);

    if (!IA.disponible()) throw new Error(IA.motiu() || 'La capa d\'IA no està disponible.');

    /* El tram que porta fins aquí. Vuit setmanes són el que fa que es pugui
       dir «fa un mes que», que és exactament el que un sol control no permet. */
    var desde = Math.max(0, i - 7);
    var tram = [];
    /* LA CÀRREGA DE DEBÒ AL COSTAT DE CADA CONTROL. «3 trail» no distingeix una
       setmana de sortides planes d'una de mil sis-cents metres de desnivell, i
       aquesta és justament la diferència que explica per què una setmana ha
       anat com ha anat. Sense això li estàvem demanant que ho endevinés. */
    var carr = carregues_(h);
    for (var t = desde; t <= i; t++) {
      var lc = liniaCarrega_(carr[h[t].data]);
      /* ELS DIES QUE HAN PASSAT, ESCRITS. Una llista de controls sembla una
         llista de setmanes seguides, i entre dos n'hi pot haver quinze. */
      var fa = t > 0 ? diesEntre(h[t - 1].data, h[t].data) : 0;
      if (t > desde && fa > LLINDAR.diesTolerats[1]) {
        var mig = fa > LLINDAR.represa ? entremig_(h[t - 1].data, h[t].data) : '';
        tram.push('  [' + fa + ' dies sense cap control' + (mig ? '; en aquest temps: ' + mig : '') + ']');
      }
      tram.push('- ' + h[t].data + ': ' + linia_(h[t]) +
                (lc ? '\n    entrenat ' + (carr[h[t].data].seguit ? 'des del control anterior (' + fa + ' dies)'
                                               : 'els 7 dies d\'abans') + ': ' + lc : '') +
                (t === i ? '   ← aquest' : ''));
    }

    var objectius = [];
    if (f && f.kcal) objectius.push(f.kcal + ' kcal');
    if (f && f.proteina) objectius.push(f.proteina + ' g de proteïna');

    var dades =
      (f ? 'El seu objectiu ara: ' + nomFase_(f) + '\n' : '') +
      (objectius.length ? 'El que es proposa cada dia: ' + objectius.join(', ') + '\n' : '') +
      (f && f.resum ? 'Pla: ' + f.resum + '\n' : '') +
      '\nEls últims ' + (i - desde + 1) + ' controls, amb la data, del més antic al més recent:\n' +
      tram.join('\n') + '\n' +
      '\nEl que han detectat les regles en aquest:\n' +
      (avisos.length ? avisos.map(function (a) { return '- ' + a.text; }).join('\n')
                     : '- res destacable');

    var r = IA.genera({
      sistema: 'Ets el preparador d\'en Pol i li parles directe, sense floritures i sense ' +
               'sermons.\n' +
               'Mira el tram sencer abans de parlar, no només l\'última fila: el que val és ' +
               'la tendència i si aquesta setmana la trenca o la segueix. Digues on és ' +
               'respecte del seu objectiu.\n' +
               'MIRA LES DATES. Els controls no sempre són setmanals: si entre dos hi ha ' +
               'setmanes o mesos, el canvi és de tot aquell temps. No el jutgis com el d\'una ' +
               'setmana ni diguis que és massa gran per ser real. El primer control ' +
               'després d\'una aturada és un nou punt de partida.\n' +
               'L\'OBJECTIU ÉS EL QUE TENS ESCRIT I CAP ALTRE. No donis per fet que prepara ' +
               'cap cursa ni que el trail va primer si no ho diu.\n' +
               'NO SEGUEIX CAP PLA, I NO EN VOL CAP. Entrena tot el que pot i tant com pot. La ' +
               'teva feina és analitzar el que ha fet: no li posis sessions per setmana, no ' +
               'diguis que n\'ha fet poques o que n\'hi falten, i no classifiquis les ' +
               'sortides en llargues o curtes. Parla per esports —trail, gravel, rodet i ' +
               'força—, que tots compten igual, i compara amb el que ha fet ell abans.\n' +
               'El control es fa en dejú: el que entrena aquell dia compta per al següent. ' +
               'Quan hi hagi la línia «entrenat», fes-la servir: els quilòmetres d\'esforç ' +
               '(a peu, km + desnivell/100; en gravel, km/3 + desnivell/100; al rodet, ' +
               'minuts/10) et diuen a tu el que va costar la setmana, i el nombre de ' +
               'sortides no. A ell no li parlis de km-esforç, que no li diu res: digues-li hores, ' +
               'quilòmetres i desnivell. Una setmana de molta càrrega explica un pes que no baixa, una ' +
               'energia baixa o una gana disparada; una de poca càrrega n\'explica unes ' +
               'altres.\n' +
               'Els avisos de les regles ja els té escrits a la pantalla, o sigui que no els ' +
               'repeteixis tal qual: lliga\'ls i digues què volen dir de conjunt.\n' +
               'Reconeix clarament el que ha fet bé. Quan una dada no quadra, digues-ho sense ' +
               'embuts però explica el perquè fisiològic. No li expliquis coses que ja se sap.\n' +
               'Català, entre 100 i 160 paraules, un o dos paràgrafs, sense llistes ni ' +
               'titolets. Acaba amb la conclusió més útil que en treus: sobre el que menja, ' +
               'com descansa o com respon el cos, no sobre quant ha d\'entrenar.',
      missatges: [{ role: 'user', parts: [{ text: dades }] }],
      model: 'bo',
      maxTokens: 1600,          // el que rumia també hi compta: vegeu 50_IA.gs
      temperatura: 0.4
    });
    return { comentari: String(r && r.text || '').trim(), data: data,
             tallat: !!r.tallat };
  }

  function linia_(c) {
    var t = [];
    if (c.pes !== null) t.push(coma(c.pes) + ' kg');
    if (c.cintura !== null) t.push('cintura ' + coma(c.cintura) + ' cm' + (c.cinturaValida ? '' : ' (invàlida)'));
    if (c.trail !== null) t.push(c.trail + ' trail');
    if (c.gravel !== null) t.push(c.gravel + ' gravel');
    if (c.rodet !== null) t.push(c.rodet + ' rodet');
    if (c.gravel === null && c.rodet === null && c.bici !== null) t.push(c.bici + ' bici');
    if (c.forca !== null) t.push(c.forca + ' força');
    if (c.energia) t.push('energia ' + c.energia);
    if (c.son) t.push('son ' + c.son);
    if (c.gana) t.push('gana ' + c.gana);
    if (c.dieta) t.push('dieta ' + c.dieta);
    return t.join(' · ');
  }

  /**
   * ══════════════════════════════════════════════════════════════════════
   * QUÈ ES VEU A LES FOTOS
   * ══════════════════════════════════════════════════════════════════════
   *
   * PER QUÈ EXISTEIX AIXÒ. Les fotos portaven un any servint per mirar-se-les,
   * i mirar-se-les no serveix de res: ell ja es veu cada dia al mirall, i dues
   * fotos separades per un mes se li assemblen. Fer-les tenia sentit perquè
   * algú les comparés de debò; qui les pot comparar és qui pot posar la
   * primera i l'última una al costat de l'altra i dir on ha canviat el
   * contorn. Fins ara aquí només hi havia una galeria, o sigui que la feina
   * de fer-les no la cobrava ningú.
   *
   * COM ES TRIEN. Per angle, la MÉS VELLA i la del control que estàs mirant.
   * La comparació que val és la del mateix angle separada pel màxim de temps
   * possible: dues de seguides no diuen res perquè encara no hi ha res per
   * veure-hi. Si un angle no té foto en aquest control, s'agafa l'última que
   * en tingui —val més comparar amb la de fa quinze dies que no comparar.
   *
   * HI VAN LES XIFRES AL COSTAT. Sense elles la lectura és una impressió; amb
   * elles pot dir la cosa que de debò val: que el pes hagi baixat i el contorn
   * no, o al revés.
   *
   * NO ES DESA ENLLOC. És una lectura, no una dada: el que compta i es guarda
   * són els números. El navegador se'n recorda perquè tornar a obrir la
   * pantalla no et costi una altra petició.
   */
  var ANGLES = [['frontal', 'de front'], ['perfil', 'de perfil'], ['esquena', 'd\'esquena']];

  function fotoPart_(id) {
    var blob = DriveApp.getFileById(id).getBlob();
    var mena = String(blob.getContentType() || '');
    if (mena.indexOf('image/') !== 0) mena = 'image/jpeg';
    return { inlineData: { mimeType: mena, data: Utilities.base64Encode(blob.getBytes()) } };
  }

  function analitzaFotos(data) {
    var h = controls();
    if (!h.length) throw new Error('Encara no hi ha cap control.');

    var i = h.length - 1;
    for (var k = 0; k < h.length; k++) if (h[k].data === data) i = k;
    var cur = h[i];

    if (!IA.disponible()) throw new Error(IA.motiu() || 'La capa d\'IA no està disponible.');

    var jocs = [];
    ANGLES.forEach(function (a) {
      var ara = null;
      for (var k2 = i; k2 >= 0; k2--) if (h[k2].fotos[a[0]]) { ara = h[k2]; break; }
      if (!ara) return;
      var abans = null;
      for (var j = 0; j < h.length; j++) if (h[j].fotos[a[0]]) { abans = h[j]; break; }
      if (abans && abans.data === ara.data) abans = null;
      jocs.push({ angle: a, ara: ara, abans: abans });
    });

    if (!jocs.length) throw new Error('Encara no hi ha cap foto per mirar.');

    var f = faseDe(pla(), cur.data);
    var parts = [{ text:
      'Fotos de seguiment físic, sempre la mateixa persona i sempre el mateix protocol ' +
      '(mateix lloc, mateixa llum, càmera a l\'alçada del melic).' +
      (f ? ' El seu objectiu ara: ' + nomFase_(f) + '.' : '') +
      ' Van per angle. Quan d\'un angle n\'hi ha dues, la primera és la més antiga i la ' +
      'segona la d\'ara; al costat de cadascuna hi ha les xifres d\'aquell dia.' }];

    var quantes = 0, desde = null;
    jocs.forEach(function (jc) {
      if (jc.abans) {
        try {
          var p1 = fotoPart_(jc.abans.fotos[jc.angle[0]]);
          parts.push({ text: 'Vista ' + jc.angle[1] + ' — ABANS, ' + jc.abans.data +
                             ' (' + linia_(jc.abans) + '):' });
          parts.push(p1);
          quantes++;
          if (!desde || jc.abans.data < desde) desde = jc.abans.data;
        } catch (err) {
          Log.avis('seguiment.fotos', 'No he pogut llegir una foto: ' + err.message);
        }
      }
      try {
        var p2 = fotoPart_(jc.ara.fotos[jc.angle[0]]);
        parts.push({ text: 'Vista ' + jc.angle[1] + ' — ARA, ' + jc.ara.data +
                           ' (' + linia_(jc.ara) + '):' });
        parts.push(p2);
        quantes++;
      } catch (err2) {
        Log.avis('seguiment.fotos', 'No he pogut llegir una foto: ' + err2.message);
      }
    });

    if (!quantes) throw new Error('Les fotos són al full però no s\'han pogut llegir del Drive.');

    var r = IA.genera({
      /* LA INSTRUCCIÓ ÉS LA MEITAT DE LA FEINA. Sense demanar-li ON mira,
         contesta el que contesten tots: que es veu progrés i que segueixi
         així. El que ell no es pot dir sol és on s'acumula, què s'ha mogut i
         què no, i si la postura o la llum li estan enganyant la comparació. */
      sistema: 'Ets el preparador d\'en Pol i li llegeixes les fotos de seguiment: ' +
               'la lectura que ell no es pot fer sol, perquè es veu cada dia al mirall i ' +
               'no sap comparar-se amb si mateix.\n' +
               'Mira les imatges abans de dir res i digues QUÈ HI VEUS I ON: on s\'acumula ' +
               'el greix, com estan el contorn de la cintura i el maluc, quina massa es veu a ' +
               'espatlles, esquena, braços i cames, i si la postura, la llum o l\'enquadrament ' +
               'poden estar enganyant la comparació.\n' +
               'Quan d\'un angle hi hagi dues fotos, digues què ha canviat i on, amb concreció. ' +
               'Si no es veu cap canvi, digues-ho clar: inventar-ne un és el pitjor que pots fer ' +
               'aquí, perquè llavors les fotos deixen de servir.\n' +
               'Lliga-ho amb les xifres: si el pes ha baixat i el contorn no s\'ha mogut, o al ' +
               'revés, això és el que li interessa saber.\n' +
               'Mira les dates: digues el temps que hi ha entre les dues fotos i jutja el canvi ' +
               'segons aquest temps. L\'objectiu és el que tens escrit i cap altre: no parlis de ' +
               'cap cursa si no hi consta.\n' +
               'Ni afalagar ni sermonejar. Català, entre 120 i 200 paraules, dos o tres ' +
               'paràgrafs curts, sense llistes ni titolets. Acaba amb la conclusió ' +
               'més útil que en treus, sense posar-li cap pla d\'entrenament.',
      missatges: [{ role: 'user', parts: parts }],
      model: 'bo',
      /* AMPLE, I NO PER ESCRIURE MÉS. Els models que rumien compten el que
         rumien dins d'aquest sostre, i mirar sis fotos i comparar-les és
         justament la feina on més s'hi entretenen. Amb nou-cents, el que va
         arribar van ser trenta paraules i una frase a mitges. */
      maxTokens: 2400,
      temperatura: 0.3
    });

    Log.info('seguiment.fotos', 'Fotos llegides',
             { data: cur.data, fotos: quantes, tallat: !!r.tallat });
    return {
      comentari: String(r && r.text || '').trim(),
      data: cur.data, fotos: quantes, desde: desde,
      /* Si tot i així s'ha quedat a mitges, es diu. Mitja lectura del cos no
         és mitja lectura: és una que diu una cosa diferent. */
      tallat: !!r.tallat
    };
  }

  // ------------------------------------------------------ CONTEXT I RESUMS
  /* CURT, com mana el contracte. El pla sencer no hi cap ni hi ha de cabre:
     el que ha de saber sempre és on ets i què toca. La resta la demana amb
     l'eina si li fa falta. */
  function contextIA() {
    var h = controls();
    var plaM = pla();
    var e = estat();
    var f = faseDe(plaM, Utils.avui());

    if (!h.length) {
      return 'Seguiment FitFat: encara no hi ha cap control' +
             (e.pendent ? '. Avui en toca un.' : '.');
    }
    var u = h[h.length - 1];
    var t = ['Seguiment FitFat' + (f ? ' · objectiu: ' + nomFase_(f) : '') + ':'];
    t.push('- Últim control (' + u.data + ', fa ' + e.fa + ' dies): ' + linia_(u));
    if (h.length > 1) {
      var v = analitza(h, h.length - 1);
      t.push('- Veredicte: ' + veredicte(v).toLowerCase() + '.');
      if (v.length) t.push('- ' + v.map(function (a) { return a.text.split('.')[0] + '.'; }).join(' '));
    }
    if (e.pendent) t.push('- HI HA UN CONTROL PENDENT avui.');
    if (f && f.resum) t.push('- Pla: ' + f.resum);
    return t.join('\n');
  }

  /**
   * El control setmanal, com a números per creuar.
   *
   * AQUÍ JA VE PER SETMANES: una fila cada diumenge. Per això `minimDies` és
   * 1 —una pesada ÉS la dada d'aquella setmana— i l'agregació és la mitjana,
   * que amb un sol valor és aquell valor.
   *
   * LES SENSACIONS TAMBÉ SÓN NÚMEROS. «Malament / normal / bé» és un ordre,
   * i Spearman treballa amb ordres: convertir-ho a 1-2-3 no s'inventa cap
   * distància perquè les distàncies no les mira. Sense això, la meitat
   * interessant del control —com dorms, quina gana tens— no es podria creuar
   * amb res, i és justament la que no surt de cap altre lloc.
   *
   * LES FAMÍLIES separen el que seria trivial: pes i cintura van junts per
   * definició, i les quatre sensacions es responen el mateix dia i de la
   * mateixa tirada.
   */
  function seriesDiaries(desde, fins) {
    var h = controls().filter(function (c) { return c.data >= desde && c.data <= fins; });
    if (h.length < 8) return [];

    var ESCALA = {
      energia: { baixa: 1, normal: 2, alta: 3 },
      son:     { malament: 1, normal: 2, 'bé': 3, be: 3 },
      gana:    { poca: 1, normal: 2, molta: 3 },
      dieta:   { malament: 1, 'a mitges': 2, 'bé': 3, be: 3 }
    };

    var treu = function (camp, mapa) {
      var dies = {};
      h.forEach(function (c) {
        var v = mapa ? mapa[String(c[camp]).toLowerCase()] : c[camp];
        if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return;
        if (!mapa && Number(v) === 0) return;      // 0 al full vol dir «no ho vaig posar»
        dies[c.data] = Number(v);
      });
      return dies;
    };

    var fes = function (id, nom, unitat, dies, familia, amunt) {
      if (Object.keys(dies).length < 8) return null;
      return { id: id, nom: nom, unitat: unitat, agrega: 'mitjana',
               familia: familia, minimDies: 1, millorAmunt: amunt, dies: dies };
    };

    return [
      fes('pes', 'pes', 'kg', treu('pes'), 'cos', false),
      fes('cintura', 'cintura', 'cm', treu('cintura'), 'cos', false),
      fes('forca', 'força', '', treu('forca'), 'esforc', true),
      fes('trail', 'trail', '', treu('trail'), 'esforc', true),
      fes('gravel', 'gravel', '', treu('gravel'), 'esforc', true),
      fes('rodet', 'rodet', '', treu('rodet'), 'esforc', true),
      fes('energia', 'energia', '', treu('energia', ESCALA.energia), 'sensacions', true),
      fes('son', 'son', '', treu('son', ESCALA.son), 'sensacions', true),
      fes('gana', 'gana', '', treu('gana', ESCALA.gana), 'sensacions', null),
      fes('dieta', 'dieta seguida', '', treu('dieta', ESCALA.dieta), 'sensacions', true)
    ].filter(Boolean);
  }

  function resumPeriode(desde, fins) {
    var h = controls().filter(function (c) { return c.data >= desde && c.data <= fins; });
    if (!h.length) return null;
    var tots = controls();
    var linies = h.map(function (c) {
      var i = tots.map(function (x) { return x.data; }).indexOf(c.data);
      return c.data + ': ' + linia_(c) + ' — ' + veredicte(analitza(tots, i)).toLowerCase();
    });
    return { titol: 'Seguiment FitFat', linies: linies };
  }

  /**
   * Quina mesura s'ha d'ensenyar al visor.
   *
   * Torna `_params` perquè el client sàpiga quina obrir, i les xifres de
   * les puntes perquè JEFE en pugui dir una frase sense demanar res més. El
   * dibuix no es fa aquí: el fa la pantalla, que és qui el sap fer.
   */
  function mesuraPerAEnsenyar(a) {
    var MESURES = {
      pes:     { nom: 'pes',     camp: 'pes',     unitat: 'kg' },
      cintura: { nom: 'cintura', camp: 'cintura', unitat: 'cm' },
      forca:   { nom: 'força',   camp: 'forca',   unitat: '' },
      trail:   { nom: 'trail',   camp: 'trail',   unitat: '' },
      gravel:  { nom: 'gravel',  camp: 'gravel',  unitat: '' },
      rodet:   { nom: 'rodet',   camp: 'rodet',   unitat: '' }
    };
    var demanat = Utils.aixafa(String((a && a.quina) || 'pes'));
    var clau = 'pes';
    for (var k in MESURES) {
      if (Utils.aixafa(MESURES[k].nom) === demanat || k === demanat) { clau = k; break; }
    }
    var m = MESURES[clau];

    var punts = controls().filter(function (c) {
      if (c[m.camp] === null || c[m.camp] === undefined || c[m.camp] === '') return false;
      if (clau === 'cintura' && !c.cinturaValida) return false;
      return true;
    });

    return {
      _params: { quina: clau },
      pantalla: 'oberta',
      mesura: m.nom,
      files: punts.length,
      primer: punts.length ? punts[0][m.camp] : null,
      ultim: punts.length ? punts[punts.length - 1][m.camp] : null,
      unitat: m.unitat
    };
  }

  function perALaIA(quants) {
    var h = controls();
    var n = Math.max(1, Math.min(52, Number(quants) || 12));
    var tall = h.slice(Math.max(0, h.length - n));
    return {
      files: h.length,
      controls: tall.slice().reverse().map(function (c, k) {
        var i = h.length - 1 - k;
        return {
          data: c.data, pes: c.pes, cintura: c.cintura, cinturaValida: c.cinturaValida,
          trail: c.trail, gravel: c.gravel, rodet: c.rodet, forca: c.forca,
          energia: c.energia, son: c.son, gana: c.gana, dieta: c.dieta,
          veredicte: veredicte(analitza(h, i))
        };
      })
    };
  }

  /**
   * EL CONTROL DE LA SETMANA, QUE JA TOCAVA.
   *
   * Una setmana sense control és una setmana que desapareix de la sèrie, i
   * aquí el valor és justament la sèrie: una xifra sola no diu res.
   */
  function senyals() {
    var e = estat();
    if (!e.pendent) return [];
    if (e.fa !== null && e.fa < 8) return [];
    return [{
      id: 'seg_control:' + e.avui,
      titol: 'Seguiment FitFat',
      text: (e.fa === null ? 'Encara no hi ha cap control.'
                           : 'Fa ' + e.fa + ' dies de l\'últim control.') +
            ' Són dues xifres i trenta segons; sense elles, la setmana no compta.',
      urgencia: 1,
      accio: 'seguiment'
    }];
  }

  return {
    senyals: senyals,
    pantalla: pantalla,
    estat: estat,
    diaDelControl: diaDelControl,
    desaControl: desaControl,
    desaObjectiu: desaObjectiu,
    apuntaPerNom: apuntaPerNom,
    carpetaFotos: carpeta_,
    pujaFoto: pujaFoto,
    esborraFoto: esborraFoto,
    comenta: comenta,
    analitzaFotos: analitzaFotos,
    contextIA: contextIA,
    resumPeriode: resumPeriode,
    seriesDiaries: seriesDiaries,
    perALaIA: perALaIA,
    mesuraPerAEnsenyar: mesuraPerAEnsenyar,
    analitza: analitza,
    veredicte: veredicte,
    LLINDAR: LLINDAR
  };
})();
