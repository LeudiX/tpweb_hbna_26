import type {
  Category,
  Comment,
  Data,
  Event,
  Place,
  Report,
  Request,
  User,
} from "../model";
import type {
  ApiAuthUser,
  ApiCategory,
  ApiComment,
  ApiComplaint,
  ApiDirectoryUser,
  ApiEvent,
  ApiLocation,
  ApiLocationRequest,
  ApiReaction,
  ApiUser,
} from "./types";

export function mapCategory(category: ApiCategory): Category {
  return {
    id: category.id,
    name: category.name,
    description: category.description ?? "",
    icon: category.icon,
    color: category.color,
  };
}

export function mapLocation(location: ApiLocation): Place {
  return {
    id: location.id,
    name: location.name,
    description: location.description,
    category: location.categoryId,
    coords: [location.latitude, location.longitude],
    official: location.its_official,
    address: location.address,
    hours: location.hours,
    visits: location.visits,
    art: location.art,
  };
}

export function mapUser(user: ApiUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    badge: user.lapel,
    role: user.role === "manager" ? "gestor" : "usuario",
    blocked: user.suspended,
    faculty: user.faculty,
    suspensionReason: user.reason_suspension ?? undefined,
  };
}

export function mapAuthUser(user: ApiAuthUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    badge: user.lapel,
    role: user.role === "manager" ? "gestor" : "usuario",
    blocked: false,
    faculty: user.faculty,
  };
}

export function mapDirectoryUser(user: ApiDirectoryUser): User {
  return {
    id: user.id,
    name: user.name,
    email: "",
    badge: "",
    role: user.role === "manager" ? "gestor" : "usuario",
    blocked: false,
    faculty: user.faculty,
  };
}

export function mapEvent(
  event: ApiEvent,
  votes: Event["votes"] = {},
): Event {
  return {
    id: event.id,
    name: event.name,
    description: event.description ?? "",
    category: event.categoryId,
    coords: [event.latitude, event.longitude],
    organizer: event.organizer,
    author: event.organizerId,
    start: event.start_date,
    end: event.end_date,
    faculty: event.faculty,
    career: event.career,
    featured: event.outstanding,
    positive: event.positive,
    negative: event.negative,
    visits: event.visits,
    place: event.place,
    art: event.art,
    votes,
  };
}

export function mapComment(comment: ApiComment): Comment {
  return {
    id: comment.id,
    event: comment.eventId,
    author: comment.userId,
    text: comment.text,
    date: comment.created_at,
  };
}

export function mapComplaint(complaint: ApiComplaint): Report {
  return {
    id: complaint.id,
    event: complaint.eventId,
    author: complaint.userId,
    reason: complaint.reason,
    ignored: complaint.ignored,
  };
}

export function mapRequest(request: ApiLocationRequest): Request {
  return {
    id: request.id,
    name: request.name,
    category: request.categoryId,
    description: request.description ?? "",
    coords: [request.latitude, request.longitude],
    reason: request.reason,
    author: request.applicantId,
    status: request.status,
    response: request.response ?? "",
    date: request.created_at,
  };
}

export function votesByEvent(reactions: ApiReaction[]) {
  const result = new Map<string, Event["votes"]>();
  for (const reaction of reactions) {
    const votes = result.get(reaction.eventId) ?? {};
    votes[reaction.userId] = reaction.type;
    result.set(reaction.eventId, votes);
  }
  return result;
}

export function emptyData(): Data {
  return {
    categories: [],
    places: [],
    events: [],
    users: [],
    comments: [],
    reports: [],
    requests: [],
  };
}
