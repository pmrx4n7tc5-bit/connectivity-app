export type EventCategory = "food" | "sports" | "learning" | "social" | "business" | "wellness" | "arts" | "tech";

export interface MapEvent {
  id: string;
  name: string;
  category: EventCategory;
  lat: number;
  lng: number;
  location: string;
  address: string;
  date: string;
  time: string;
  description: string;
  estimatedParticipants: number;
  interestedCount: number;
  attendingCount: number;
  isOnline: boolean;
}

export interface MeetingSpot {
  id: string;
  name: string;
  type: "football-field" | "basketball-court" | "park" | "library" | "cafe" | "university" | "gym" | "community-center";
  lat: number;
  lng: number;
  location: string;
  address: string;
  description: string;
  upcomingActivity?: {
    label: string;
    day: string;
    time: string;
    peopleCount: number;
  };
}

export const categoryColors: Record<EventCategory, string> = {
  food: "#e67e22",
  sports: "#27ae60",
  learning: "#3498db",
  social: "#e74c3c",
  business: "#8e44ad",
  wellness: "#1abc9c",
  arts: "#f39c12",
  tech: "#2c3e50",
};

export const categoryLabels: Record<EventCategory, string> = {
  food: "Essen & Trinken",
  sports: "Sport",
  learning: "Lernen",
  social: "Soziales",
  business: "Business",
  wellness: "Wellness",
  arts: "Kunst & Kultur",
  tech: "Technik",
};

export const spotTypeLabels: Record<MeetingSpot["type"], string> = {
  "football-field": "Fußballplatz",
  "basketball-court": "Basketballplatz",
  park: "Park",
  library: "Bibliothek",
  cafe: "Café",
  university: "Universität",
  gym: "Fitnessstudio",
  "community-center": "Gemeindezentrum",
};

export const mockEvents: MapEvent[] = [
  // Vienna
  { id: "ev1", name: "Viennese Baking Workshop", category: "food", lat: 48.2082, lng: 16.3738, location: "Vienna", address: "Naschmarkt, Wien", date: "2026-03-28", time: "10:00–14:00", description: "Learn to bake authentic Viennese pastries including apple strudel and Sachertorte with local bakers.", estimatedParticipants: 25, interestedCount: 42, attendingCount: 18, isOnline: false },
  { id: "ev2", name: "Startup Pitch Night", category: "business", lat: 48.2115, lng: 16.3835, location: "Vienna", address: "WeXelerate, Praterstraße 1", date: "2026-04-02", time: "18:00–21:00", description: "Entrepreneurs pitch ideas and network with investors and mentors.", estimatedParticipants: 60, interestedCount: 95, attendingCount: 47, isOnline: false },
  { id: "ev3", name: "Yoga in the Park", category: "wellness", lat: 48.2143, lng: 16.4000, location: "Vienna", address: "Prater Hauptallee", date: "2026-04-05", time: "08:00–09:30", description: "Morning yoga session open to all levels. Bring your own mat.", estimatedParticipants: 30, interestedCount: 55, attendingCount: 22, isOnline: false },
  { id: "ev4", name: "Photography Walk", category: "arts", lat: 48.1986, lng: 16.3651, location: "Vienna", address: "Museumsquartier", date: "2026-03-22", time: "15:00–18:00", description: "Guided street photography walk through Vienna's cultural quarter.", estimatedParticipants: 15, interestedCount: 33, attendingCount: 12, isOnline: false },
  { id: "ev5", name: "Math Study Group", category: "learning", lat: 48.2137, lng: 16.3600, location: "Vienna", address: "Universität Wien, Hauptgebäude", date: "2026-03-20", time: "16:00–18:00", description: "Weekly study group for university math courses. All levels welcome.", estimatedParticipants: 12, interestedCount: 20, attendingCount: 8, isOnline: false },

  // Berlin
  { id: "ev6", name: "Street Food Festival", category: "food", lat: 52.5013, lng: 13.4025, location: "Berlin", address: "Markthalle Neun, Kreuzberg", date: "2026-04-10", time: "11:00–20:00", description: "International street food from 30+ vendors. Live music and cooking demos.", estimatedParticipants: 500, interestedCount: 820, attendingCount: 340, isOnline: false },
  { id: "ev7", name: "Hackathon: Green Tech", category: "tech", lat: 52.5200, lng: 13.4050, location: "Berlin", address: "Factory Berlin, Mitte", date: "2026-04-18", time: "09:00–21:00", description: "48-hour hackathon focused on sustainability and green technology solutions.", estimatedParticipants: 100, interestedCount: 180, attendingCount: 75, isOnline: false },
  { id: "ev8", name: "Community Basketball Tournament", category: "sports", lat: 52.4870, lng: 13.4250, location: "Berlin", address: "Tempelhofer Feld", date: "2026-04-12", time: "10:00–17:00", description: "3v3 basketball tournament open to all skill levels. Prizes for winners!", estimatedParticipants: 80, interestedCount: 120, attendingCount: 56, isOnline: false },
  { id: "ev9", name: "German Language Exchange", category: "learning", lat: 52.5110, lng: 13.3890, location: "Berlin", address: "Café Einstein, Unter den Linden", date: "2026-03-25", time: "19:00–21:00", description: "Practice German with native speakers in a relaxed café setting.", estimatedParticipants: 20, interestedCount: 45, attendingCount: 16, isOnline: false },

  // Munich
  { id: "ev10", name: "Biergarten Networking", category: "social", lat: 48.1521, lng: 11.5820, location: "Munich", address: "Englischer Garten", date: "2026-04-15", time: "17:00–20:00", description: "Casual networking over beer and pretzels in Munich's famous garden.", estimatedParticipants: 40, interestedCount: 75, attendingCount: 28, isOnline: false },
  { id: "ev11", name: "Machine Learning Meetup", category: "tech", lat: 48.1372, lng: 11.5755, location: "Munich", address: "TUM Campus, Garching", date: "2026-04-08", time: "18:30–20:30", description: "Monthly meetup discussing latest ML papers and hands-on coding sessions.", estimatedParticipants: 35, interestedCount: 68, attendingCount: 25, isOnline: false },

  // Zurich
  { id: "ev12", name: "Hiking Group Kickoff", category: "sports", lat: 47.3769, lng: 8.5417, location: "Zurich", address: "Zürich Hauptbahnhof", date: "2026-04-20", time: "07:00–16:00", description: "Join us for a day hike in the Swiss Alps. All fitness levels welcome.", estimatedParticipants: 20, interestedCount: 50, attendingCount: 14, isOnline: false },
  { id: "ev13", name: "Finance & Investing Workshop", category: "business", lat: 47.3744, lng: 8.5410, location: "Zurich", address: "Impact Hub Zürich", date: "2026-04-03", time: "14:00–17:00", description: "Learn the basics of investing, ETFs, and personal finance management.", estimatedParticipants: 30, interestedCount: 62, attendingCount: 22, isOnline: false },

  // London
  { id: "ev14", name: "Creative Writing Circle", category: "arts", lat: 51.5194, lng: -0.1270, location: "London", address: "British Library", date: "2026-03-30", time: "14:00–16:00", description: "Share your stories and poems in a supportive writers' group.", estimatedParticipants: 15, interestedCount: 28, attendingCount: 11, isOnline: false },
  { id: "ev15", name: "Saturday Morning Run Club", category: "sports", lat: 51.5074, lng: -0.1278, location: "London", address: "Hyde Park", date: "2026-03-22", time: "08:00–09:30", description: "Weekly 5K–10K run through Hyde Park. All paces welcome.", estimatedParticipants: 45, interestedCount: 80, attendingCount: 35, isOnline: false },

  // Paris
  { id: "ev16", name: "French Cooking Class", category: "food", lat: 48.8566, lng: 2.3522, location: "Paris", address: "Le Marais, Paris", date: "2026-04-06", time: "10:00–13:00", description: "Learn classic French dishes: coq au vin, crêpes, and soufflé.", estimatedParticipants: 12, interestedCount: 38, attendingCount: 10, isOnline: false },
  { id: "ev17", name: "Art & Wine Evening", category: "social", lat: 48.8610, lng: 2.3370, location: "Paris", address: "Near Musée du Louvre", date: "2026-04-09", time: "19:00–22:00", description: "Paint and sip evening with a professional art instructor.", estimatedParticipants: 20, interestedCount: 45, attendingCount: 15, isOnline: false },

  // Amsterdam
  { id: "ev18", name: "Cycling & Coffee Tour", category: "social", lat: 52.3676, lng: 4.9041, location: "Amsterdam", address: "Vondelpark", date: "2026-04-11", time: "10:00–14:00", description: "Explore Amsterdam's hidden cafés by bike with fellow enthusiasts.", estimatedParticipants: 15, interestedCount: 30, attendingCount: 12, isOnline: false },

  // Online events
  { id: "ev19", name: "Global Book Club", category: "learning", lat: 48.2082, lng: 16.3738, location: "Online", address: "Zoom", date: "2026-04-01", time: "20:00–21:30", description: "Monthly book club reading 'Sapiens' by Yuval Noah Harari. Open to all.", estimatedParticipants: 50, interestedCount: 130, attendingCount: 45, isOnline: true },
  { id: "ev20", name: "Online Meditation Circle", category: "wellness", lat: 48.2082, lng: 16.4000, location: "Online", address: "Google Meet", date: "2026-03-23", time: "07:00–07:45", description: "Start your day with guided meditation and breathwork.", estimatedParticipants: 30, interestedCount: 70, attendingCount: 25, isOnline: true },
  { id: "ev21", name: "Intro to 3D Printing Webinar", category: "tech", lat: 52.5200, lng: 13.3050, location: "Online", address: "YouTube Live", date: "2026-04-14", time: "18:00–19:30", description: "Beginner-friendly webinar on 3D printing fundamentals and CAD software.", estimatedParticipants: 100, interestedCount: 200, attendingCount: 60, isOnline: true },
  { id: "ev22", name: "Public Speaking Practice", category: "business", lat: 51.5074, lng: -0.0500, location: "Online", address: "Zoom", date: "2026-03-27", time: "19:00–20:30", description: "Practice speeches in a friendly online Toastmasters-style group.", estimatedParticipants: 20, interestedCount: 55, attendingCount: 18, isOnline: true },

  // More diverse cities
  { id: "ev23", name: "Woodworking Beginners", category: "arts", lat: 48.3064, lng: 14.2858, location: "Linz", address: "Atelierhaus Salzamt", date: "2026-04-22", time: "10:00–15:00", description: "Build your first cutting board! Tools and materials provided.", estimatedParticipants: 10, interestedCount: 22, attendingCount: 7, isOnline: false },
  { id: "ev24", name: "Salsa Night", category: "social", lat: 47.0707, lng: 15.4395, location: "Graz", address: "Stadtpark, Graz", date: "2026-04-19", time: "20:00–23:00", description: "Open-air salsa dancing with a live band. No partner needed.", estimatedParticipants: 60, interestedCount: 100, attendingCount: 42, isOnline: false },
  { id: "ev25", name: "Electronics Repair Café", category: "tech", lat: 47.2692, lng: 11.4041, location: "Innsbruck", address: "Werkstätte Wattens", date: "2026-04-25", time: "14:00–17:00", description: "Bring broken electronics and learn to fix them with experienced volunteers.", estimatedParticipants: 15, interestedCount: 30, attendingCount: 10, isOnline: false },
  { id: "ev26", name: "Urban Gardening Workshop", category: "wellness", lat: 47.8095, lng: 13.0550, location: "Salzburg", address: "Kapuzinerberg Community Garden", date: "2026-04-07", time: "09:00–12:00", description: "Learn how to grow herbs and vegetables on your balcony or rooftop.", estimatedParticipants: 18, interestedCount: 35, attendingCount: 13, isOnline: false },

  // Prague, Rome, Barcelona
  { id: "ev27", name: "Philosophy Café", category: "learning", lat: 50.0755, lng: 14.4378, location: "Prague", address: "Café Louvre, Prague", date: "2026-04-13", time: "17:00–19:00", description: "Open discussion on existentialism and modern philosophy. All welcome.", estimatedParticipants: 15, interestedCount: 28, attendingCount: 11, isOnline: false },
  { id: "ev28", name: "Pasta Making Masterclass", category: "food", lat: 41.9028, lng: 12.4964, location: "Rome", address: "Trastevere, Roma", date: "2026-04-16", time: "11:00–14:00", description: "Handmade pasta from scratch: tagliatelle, ravioli, and gnocchi.", estimatedParticipants: 12, interestedCount: 40, attendingCount: 10, isOnline: false },
  { id: "ev29", name: "Beach Volleyball Meetup", category: "sports", lat: 41.3851, lng: 2.1734, location: "Barcelona", address: "Platja de la Barceloneta", date: "2026-04-17", time: "16:00–19:00", description: "Casual beach volleyball. Beginners and pros welcome!", estimatedParticipants: 24, interestedCount: 50, attendingCount: 18, isOnline: false },
  { id: "ev30", name: "Music Production Workshop", category: "arts", lat: 52.5200, lng: 13.4050, location: "Berlin", address: "Ableton HQ, Berlin", date: "2026-04-23", time: "14:00–18:00", description: "Hands-on intro to music production with Ableton Live. No experience needed.", estimatedParticipants: 20, interestedCount: 65, attendingCount: 16, isOnline: false },
];

export const mockMeetingSpots: MeetingSpot[] = [
  // Vienna
  { id: "sp1", name: "Prater Football Fields", type: "football-field", lat: 48.2100, lng: 16.4050, location: "Vienna", address: "Prater Hauptallee", description: "Public football pitches in the Prater park.", upcomingActivity: { label: "Football pickup game", day: "Tuesday", time: "17:00–19:00", peopleCount: 14 } },
  { id: "sp2", name: "Augarten Basketball Court", type: "basketball-court", lat: 48.2240, lng: 16.3720, location: "Vienna", address: "Augarten, 1020 Wien", description: "Open-air basketball courts in Augarten park.", upcomingActivity: { label: "3v3 Basketball", day: "Thursday", time: "18:00–20:00", peopleCount: 9 } },
  { id: "sp3", name: "Stadtpark", type: "park", lat: 48.2040, lng: 16.3795, location: "Vienna", address: "Stadtpark, 1010 Wien", description: "Vienna's central park, great for running, yoga, or meetups." },
  { id: "sp4", name: "Hauptbücherei Wien", type: "library", lat: 48.1960, lng: 16.3560, location: "Vienna", address: "Urban-Loritz-Platz 2a", description: "Main public library with quiet study spaces and group rooms.", upcomingActivity: { label: "Study group meetup", day: "Wednesday", time: "15:00–18:00", peopleCount: 6 } },
  { id: "sp5", name: "Café Central", type: "cafe", lat: 48.2105, lng: 16.3650, location: "Vienna", address: "Herrengasse 14", description: "Historic Viennese coffeehouse. Popular casual meeting spot." },

  // Berlin
  { id: "sp6", name: "Mauerpark", type: "park", lat: 52.5430, lng: 13.4020, location: "Berlin", address: "Mauerpark, Prenzlauer Berg", description: "Popular park for Sunday flea markets, karaoke, and meetups.", upcomingActivity: { label: "Sunday karaoke & hangout", day: "Sunday", time: "14:00–17:00", peopleCount: 30 } },
  { id: "sp7", name: "Tempelhofer Feld Courts", type: "basketball-court", lat: 52.4740, lng: 13.4010, location: "Berlin", address: "Tempelhofer Damm", description: "Basketball and sports courts on the former airport grounds.", upcomingActivity: { label: "Open basketball run", day: "Saturday", time: "10:00–13:00", peopleCount: 16 } },
  { id: "sp8", name: "Staatsbibliothek zu Berlin", type: "library", lat: 52.5085, lng: 13.3710, location: "Berlin", address: "Potsdamer Straße 33", description: "One of the largest libraries in Europe. Great for focused study." },

  // Munich
  { id: "sp9", name: "Englischer Garten", type: "park", lat: 48.1642, lng: 11.6054, location: "Munich", address: "Englischer Garten, München", description: "Munich's iconic park with rivers, meadows, and beer gardens.", upcomingActivity: { label: "Outdoor yoga session", day: "Saturday", time: "09:00–10:30", peopleCount: 20 } },
  { id: "sp10", name: "TUM Study Hub", type: "university", lat: 48.1497, lng: 11.5679, location: "Munich", address: "Arcisstraße 21, TUM", description: "Open study areas at Technical University of Munich.", upcomingActivity: { label: "AI study group", day: "Monday", time: "14:00–16:00", peopleCount: 8 } },

  // Zurich
  { id: "sp11", name: "Seepromenade", type: "park", lat: 47.3637, lng: 8.5415, location: "Zurich", address: "Lake Zurich Promenade", description: "Lakeside path perfect for running, walking, or meeting friends." },
  { id: "sp12", name: "ETH Zürich Library", type: "university", lat: 47.3763, lng: 8.5485, location: "Zurich", address: "Rämistrasse 101", description: "Open study spaces at ETH Zurich.", upcomingActivity: { label: "Physics study group", day: "Thursday", time: "16:00–18:00", peopleCount: 5 } },

  // London
  { id: "sp13", name: "Hyde Park Football Pitch", type: "football-field", lat: 51.5073, lng: -0.1657, location: "London", address: "Hyde Park, London", description: "Public football pitches in central London.", upcomingActivity: { label: "Weekend kickabout", day: "Saturday", time: "11:00–13:00", peopleCount: 18 } },
  { id: "sp14", name: "British Library", type: "library", lat: 51.5299, lng: -0.1271, location: "London", address: "96 Euston Rd", description: "World-class library with free reading rooms and WiFi." },

  // Paris
  { id: "sp15", name: "Jardin du Luxembourg", type: "park", lat: 48.8462, lng: 2.3371, location: "Paris", address: "Jardin du Luxembourg, 6ème", description: "Beautiful park in central Paris. Great for chess, running, or reading.", upcomingActivity: { label: "Chess meetup", day: "Sunday", time: "14:00–17:00", peopleCount: 12 } },

  // Amsterdam
  { id: "sp16", name: "Vondelpark", type: "park", lat: 52.3579, lng: 4.8686, location: "Amsterdam", address: "Vondelpark, Amsterdam", description: "Amsterdam's most popular park for sports, picnics, and social events." },

  // Graz
  { id: "sp17", name: "UniGraz Café & Study", type: "cafe", lat: 47.0770, lng: 15.4495, location: "Graz", address: "Universitätsplatz 3, Graz", description: "Café near the university, popular with students for group work." },

  // Salzburg
  { id: "sp18", name: "Kapuzinerberg Running Trail", type: "park", lat: 47.8020, lng: 13.0500, location: "Salzburg", address: "Kapuzinerberg, Salzburg", description: "Scenic hilltop trail for running and hiking.", upcomingActivity: { label: "Morning trail run", day: "Wednesday", time: "06:30–07:30", peopleCount: 7 } },
];
