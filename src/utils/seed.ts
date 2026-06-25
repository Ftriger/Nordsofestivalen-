import { collection, getDocs, writeBatch, doc, deleteDoc } from "firebase/firestore";
import { Firestore } from "firebase/firestore";
import { Event, Band } from "../types";

export const INITIAL_BANDS: Band[] = [
  {
    id: "band_oslo",
    name: "Oslo Jentekorps",
    origin: "Norge (Oslo)",
    memberCount: 35,
    contactPerson: "Mari Hansen",
    phone: "+47 987 65 432",
    email: "mari@oslojentekorps.no",
    category: "Skolekorps",
    about: "Oslo Jentekorps er et tradisjonsrikt skolekorps stiftet i 1965. Vi spiller et variert repertoar fra marsjer til moderne popmusikk og gleder oss veldig til dager fylt med opptredener og strandliv ved Blokhus!",
    accessCode: "OSLO2026",
    logoUrl: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    department: "I"
  },
  {
    id: "band_goteborg",
    name: "Göteborg Brass Band",
    origin: "Sverige (Göteborg)",
    memberCount: 28,
    contactPerson: "Johan Andersson",
    phone: "+46 70 123 45 67",
    email: "johan@goteborgbrass.se",
    category: "Brass Band",
    about: "Göteborg Brass Band ble grunnlagt i 1998 og består av dyktige amatørmusikere fra Gøteborg-området. Vi elsker Vesterhavet og Blokhus Feriecenter!",
    accessCode: "GOTE2026",
    logoUrl: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    department: "I"
  },
  {
    id: "band_bergen",
    name: "Bergen Guttemusikk",
    origin: "Norge (Bergen)",
    memberCount: 32,
    contactPerson: "Andreas Dahl",
    phone: "+47 456 78 910",
    email: "andreas@bergengutt.no",
    category: "Skolekorps",
    about: "Bergen Guttemusikkorps ble stiftet i 1918 og er kjent for sin glimrende marsjering, fengende repertoar og uforglemmelige bergenshumør.",
    accessCode: "BERG2026",
    logoUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    department: "II"
  },
  {
    id: "band_trondheim",
    name: "Trondheim Ungdomskorps",
    origin: "Norge (Trondheim)",
    memberCount: 40,
    contactPerson: "Elin Moen",
    phone: "+47 912 34 567",
    email: "elin@trondheimungdom.no",
    category: "Janitsjar",
    about: "Trondheim Ungdomskorps ble stiftet i 1972 og samler ivrige musikere fra hele Trøndelag. Vi gleder oss stort til å oppleve Blokhus i Avdeling II!",
    accessCode: "TRON2026",
    logoUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    department: "II"
  },
  {
    id: "band_blokhus",
    name: "Blokhus & Omegn Festival Band",
    origin: "Danmark (Blokhus)",
    memberCount: 45,
    contactPerson: "Lars Jensen",
    phone: "+45 20 30 40 50",
    email: "lars@blokhusband.dk",
    category: "Janitsjar",
    about: "Blokhus & Omegn Festival Band er vertskorpset som spiller under begge festivalavdelingene for å skape felles glede og musikalske broer på tvers av landene.",
    accessCode: "BLOK2026",
    logoUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    department: "begge"
  }
];

export const INITIAL_EVENTS: Event[] = [
  // ================= AVDELING I =================
  {
    id: "ev_i_1",
    department: "I",
    day: "Lørdag (20. juni)",
    time: "14:00 - 18:00",
    title: "Ankomst og registrering (Avd. I)",
    location: "Festivalkontoret ved Blokhus Feriecenter",
    description: "Alle påmeldte korps for Avdeling I ankommer, sjekker inn og henter festivalbånd, velkomstmapper, og romnøkler til leilighetene på Blokhus Feriecenter.",
    type: "social"
  },
  {
    id: "ev_i_2",
    department: "I",
    day: "Lørdag (20. juni)",
    time: "18:00 - 19:30",
    title: "Velkomstmiddag",
    location: "Fellesrestauranten (Blokhus Feriecenter)",
    description: "Det første koselige fellesmåltidet for deltakere i Avdeling I. Perfekt mulighet til å hilse på nye venner.",
    type: "social"
  },
  {
    id: "ev_i_3",
    department: "I",
    day: "Lørdag (20. juni)",
    time: "20:00 - 21:30",
    title: "Åpningskonsert og uformell samling",
    location: "Blokhus Torv (Hovedscene)",
    description: "Euro Tourist og Aalborg Kommune ønsker alle velkommen! Det lokale vertskorpset spiller uformell oppvarmingsmusikk under åpen kveldshimmel.",
    type: "ceremony",
    bands: ["band_blokhus"]
  },
  {
    id: "ev_i_4",
    department: "I",
    day: "Søndag (21. juni)",
    time: "10:00 - 11:30",
    title: "Fargerik Festivalparade",
    location: "Gatene i Blokhus",
    description: "Hele Blokhus fylles med marsjtakt, vaiende flagg og glade musikere. Paraden går gjennom sentrum og ender på torvet.",
    type: "parade",
    bands: ["band_oslo", "band_goteborg", "band_blokhus"]
  },
  {
    id: "ev_i_5",
    department: "I",
    day: "Søndag (21. juni)",
    time: "12:00 - 13:00",
    title: "Offisiell Åpningsseremoni (Avd. I)",
    location: "Torvescenen (Blokhus Torv)",
    description: "Høytidelig åpning med taler. Alle korps deltar i samspill av festivalens fellesnummer!",
    type: "ceremony",
    bands: ["band_oslo", "band_goteborg", "band_blokhus"]
  },
  {
    id: "ev_i_6",
    department: "I",
    day: "Søndag (21. juni)",
    time: "14:30 - 15:30",
    title: "Strandkonsert: Oslo Jentekorps",
    location: "Strandscenen Blokhus (ved stranden)",
    description: "Oslo Jentekorps byr på livlig sommermusikk rett ved den vakre, brede sandstranden i Blokhus.",
    type: "concert",
    bands: ["band_oslo"]
  },
  {
    id: "ev_i_7",
    department: "I",
    day: "Søndag (21. juni)",
    time: "16:00 - 17:00",
    title: "Konsert: Göteborg Brass Band",
    location: "Torvescenen (Blokhus Torv)",
    description: "Göteborg Brass Band byr på kraftfulle toner og fantastiske brass-arrangementer for lokalbefolkningen og feriegjester.",
    type: "concert",
    bands: ["band_goteborg"]
  },
  {
    id: "ev_i_8",
    department: "I",
    day: "Mandag (22. juni)",
    time: "09:30 - 14:00",
    title: "Utflukt til Fårup Sommerland",
    location: "Fårup Sommerland fornøyelsespark",
    description: "En herlig, felles fridag i en av Danmarks absolutt morsomste fornøyelsesparker! Berg-og-dalbaner, badeland og moro for alle.",
    type: "other"
  },
  {
    id: "ev_i_9",
    department: "I",
    day: "Mandag (22. juni)",
    time: "15:30 - 17:00",
    title: "Spontane musikalske øyeblikk",
    location: "Blokhus Feriecenter (Uteområdet)",
    description: "Uformelle konserter, samspill og sosiale aktiviteter ved utebassenget og grøntområdene.",
    type: "social"
  },
  {
    id: "ev_i_10",
    department: "I",
    day: "Mandag (22. juni)",
    time: "18:00 - 20:00",
    title: "Stor Grillfest",
    location: "Uteområdet (Blokhus Feriecenter)",
    description: "Vi tenner de store grillene og samler alle korpsene til deilig mat, musikk, lek og hygge ved Vesterhavet.",
    type: "social"
  },
  {
    id: "ev_i_11",
    department: "I",
    day: "Tirsdag (23. juni)",
    time: "10:00 - 12:00",
    title: "Konkurransespill & Vurdering",
    location: "Kulturhuset Blokhus",
    description: "Korpsene som har valgt å delta i konkurransen fremfører sine stykker for et profesjonelt dommerpanel.",
    type: "concert",
    bands: ["band_oslo", "band_goteborg"]
  },
  {
    id: "ev_i_12",
    department: "I",
    day: "Tirsdag (23. juni)",
    time: "14:00 - 15:30",
    title: "Avslutningsseremoni & Prisutdeling",
    location: "Blokhus Torv",
    description: "Den offisielle avslutningen for Avdeling I. Overrekkelse av diplomer, deltakerpokaler, og dommernes tilbakemeldinger.",
    type: "ceremony",
    bands: ["band_oslo", "band_goteborg", "band_blokhus"]
  },
  {
    id: "ev_i_13",
    department: "I",
    day: "Tirsdag (23. juni)",
    time: "20:00 - 22:30",
    title: "Festival-diskotek og avskjedsfest",
    location: "Hovedsalen (Blokhus Feriecenter)",
    description: "Stor diskotek- og dansekveld med DJ, lysshow og snacks for å feire en uforglemmelig uke sammen.",
    type: "social"
  },
  {
    id: "ev_i_14",
    department: "I",
    day: "Onsdag (24. juni)",
    time: "10:00",
    title: "Utsjekk og avreise (Avd. I)",
    location: "Blokhus Feriecenter",
    description: "Rommene ryddes, vi pakker bussene og tar farvel med Blokhus for denne gang med koffertene fulle av gode minner.",
    type: "other"
  },

  // ================= AVDELING II =================
  {
    id: "ev_ii_1",
    department: "II",
    day: "Torsdag (25. juni)",
    time: "14:00 - 18:00",
    title: "Ankomst og registrering (Avd. II)",
    location: "Festivalkontoret ved Blokhus Feriecenter",
    description: "Registrering, innsjekk og utdeling av romnøkler og festivalbånd til alle deltakere i Avdeling II på Blokhus Feriecenter.",
    type: "social"
  },
  {
    id: "ev_ii_2",
    department: "II",
    day: "Torsdag (25. juni)",
    time: "18:00 - 19:30",
    title: "Velkomstmiddag",
    location: "Fellesrestauranten (Blokhus Feriecenter)",
    description: "Varm og herlig velkomstmiddag for Avdeling II. Bli kjent med de andre deltakerne som skal tilbringe de neste dagene sammen.",
    type: "social"
  },
  {
    id: "ev_ii_3",
    department: "II",
    day: "Torsdag (25. juni)",
    time: "20:00 - 21:30",
    title: "Åpningskonsert og felles samling",
    location: "Blokhus Torv (Hovedscene)",
    description: "Arrangørene ønsker hjertelig velkommen til Avdeling II. Festlig oppvarmingskonsert med vårt trofaste vertskorps.",
    type: "ceremony",
    bands: ["band_blokhus"]
  },
  {
    id: "ev_ii_4",
    department: "II",
    day: "Fredag (26. juni)",
    time: "10:00 - 11:30",
    title: "Fargerik Festivalparade",
    location: "Gatene i Blokhus",
    description: "Korpsene i Avdeling II marsjerer i en fantastisk parade gjennom Blokhus' sommergater fylt med glade feriegjester.",
    type: "parade",
    bands: ["band_bergen", "band_trondheim", "band_blokhus"]
  },
  {
    id: "ev_ii_5",
    department: "II",
    day: "Fredag (26. juni)",
    time: "12:00 - 13:00",
    title: "Offisiell Åpningsseremoni (Avd. II)",
    location: "Torvescenen (Blokhus Torv)",
    description: "Offisiell åpningstale og fellesnummer spilt i harmonisk samklang av alle korpsene i Avdeling II samtidig!",
    type: "ceremony",
    bands: ["band_bergen", "band_trondheim", "band_blokhus"]
  },
  {
    id: "ev_ii_6",
    department: "II",
    day: "Fredag (26. juni)",
    time: "14:30 - 15:30",
    title: "Strandkonsert: Bergen Guttemusikk",
    location: "Strandscenen Blokhus (ved stranden)",
    description: "Bergen Guttemusikk setter fyr på stranden med glitrende musikalske perler og ekte bergensk spilleglede.",
    type: "concert",
    bands: ["band_bergen"]
  },
  {
    id: "ev_ii_7",
    department: "II",
    day: "Fredag (26. juni)",
    time: "16:00 - 17:00",
    title: "Konsert: Trondheim Ungdomskorps",
    location: "Torvescenen (Blokhus Torv)",
    description: "Trondheim Ungdomskorps leverer en fengende, moderne konsert med kjente låter og flott samspill på torvet.",
    type: "concert",
    bands: ["band_trondheim"]
  },
  {
    id: "ev_ii_8",
    department: "II",
    day: "Lørdag (27. juni)",
    time: "09:30 - 14:00",
    title: "Utflukt til Fårup Sommerland",
    location: "Fårup Sommerland fornøyelsespark",
    description: "En herlig utflukt for alle musikere og ledere i Avdeling II. Nyt dagen i berg-og-dalbanene og vannskliene!",
    type: "other"
  },
  {
    id: "ev_ii_9",
    department: "II",
    day: "Lørdag (27. juni)",
    time: "15:30 - 17:00",
    title: "Lek og uformelt samspill",
    location: "Blokhus Feriecenter (Uteområdet)",
    description: "Sosiale aktiviteter, bading og moro for medlemmene, med mulighet for spontane felles øvinger.",
    type: "social"
  },
  {
    id: "ev_ii_10",
    department: "II",
    day: "Lørdag (27. juni)",
    time: "18:00 - 20:00",
    title: "Stor Grillfest",
    location: "Uteområdet (Blokhus Feriecenter)",
    description: "Felles grilling med saftig mat, allsang og kjempegod stemning for alle deltakere i Avdeling II.",
    type: "social"
  },
  {
    id: "ev_ii_11",
    department: "II",
    day: "Søndag (28. juni)",
    time: "10:00 - 12:00",
    title: "Konkurransespill & Dommerpanel",
    location: "Kulturhuset Blokhus",
    description: "Konkurranseklasser der korpsene fremfører sine innøvde stykker og får skriftlige og muntlige tilbakemeldinger.",
    type: "concert",
    bands: ["band_bergen", "band_trondheim"]
  },
  {
    id: "ev_ii_12",
    department: "II",
    day: "Søndag (28. juni)",
    time: "14:00 - 15:30",
    title: "Avslutningsseremoni & Prisutdeling",
    location: "Blokhus Torv",
    description: "Høytidelig avslutning for Avdeling II med diplomer, trofeer, felles avslutningsmarsj og takk for nå.",
    type: "ceremony",
    bands: ["band_bergen", "band_trondheim", "band_blokhus"]
  },
  {
    id: "ev_ii_13",
    department: "II",
    day: "Søndag (28. juni)",
    time: "20:00 - 22:30",
    title: "Festival-diskotek og avskjedsfest",
    location: "Hovedsalen (Blokhus Feriecenter)",
    description: "Siste kvelden feires med god musikk, dans, fargerike lys og masse gøy for ungdommen.",
    type: "social"
  },
  {
    id: "ev_ii_14",
    department: "II",
    day: "Mandag (29. juni)",
    time: "10:00",
    title: "Utsjekk og avreise (Avd. II)",
    location: "Blokhus Feriecenter",
    description: "Vi pakker instrumenter og kofferter, sjekker ut av Blokhus Feriecenter og reiser hjemover med fantastiske sommerminner.",
    type: "other"
  }
];

export async function seedDatabaseIfNeeded(db: Firestore) {
  try {
    const eventsSnap = await getDocs(collection(db, "events"));
    const bandsSnap = await getDocs(collection(db, "bands"));

    // We also check if any event is missing department, which means we should migrate/re-seed
    const needsMigration = !eventsSnap.empty && eventsSnap.docs.some(d => !d.data().department);

    if (eventsSnap.empty || needsMigration) {
      console.log("Seeding events into Firestore...");
      const batch = writeBatch(db);
      
      // If migrating, clean first
      if (needsMigration) {
        eventsSnap.forEach((doc) => {
          batch.delete(doc.ref);
        });
      }

      INITIAL_EVENTS.forEach((ev) => {
        const docRef = doc(db, "events", ev.id);
        batch.set(docRef, ev);
      });
      await batch.commit();
      console.log("Events seeded successfully.");
    }

    if (bandsSnap.empty || needsMigration) {
      console.log("Seeding bands into Firestore...");
      const batch = writeBatch(db);

      // If migrating, clean first
      if (needsMigration) {
        bandsSnap.forEach((doc) => {
          batch.delete(doc.ref);
        });
      }

      INITIAL_BANDS.forEach((band) => {
        const docRef = doc(db, "bands", band.id);
        batch.set(docRef, band);
      });
      await batch.commit();
      console.log("Bands seeded successfully.");
    }
  } catch (error) {
    console.error("Error seeding database: ", error);
  }
}

// Function to allow admins to force restore default demo data
export async function forceResetAndSeed(db: Firestore) {
  const eventsSnap = await getDocs(collection(db, "events"));
  const bandsSnap = await getDocs(collection(db, "bands"));
  const notificationsSnap = await getDocs(collection(db, "notifications"));

  const batch = writeBatch(db);

  eventsSnap.forEach((doc) => batch.delete(doc.ref));
  bandsSnap.forEach((doc) => batch.delete(doc.ref));
  notificationsSnap.forEach((doc) => batch.delete(doc.ref));

  await batch.commit();

  const newBatch = writeBatch(db);
  INITIAL_EVENTS.forEach((ev) => {
    const docRef = doc(db, "events", ev.id);
    newBatch.set(docRef, ev);
  });
  INITIAL_BANDS.forEach((band) => {
    const docRef = doc(db, "bands", band.id);
    newBatch.set(docRef, band);
  });
  await newBatch.commit();
}
