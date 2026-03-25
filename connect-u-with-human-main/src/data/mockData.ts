export interface UserProfile {
  id: string;
  name: string;
  location: string;
  avatar: string;
  interests: string[];
  skills: string[];
  wantToLearn: string[];
  preferredAgeGroup?: string;
  connectionType: "local" | "online" | "both";
  availability: string[];
  bio: string;
}

export interface MatchResult {
  user: UserProfile;
  matchScore: number;
  matchReasons: string[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
}

export interface ChatThread {
  id: string;
  participant: UserProfile;
  messages: ChatMessage[];
  lastMessage: string;
  lastMessageTime: Date;
  unread: number;
}
