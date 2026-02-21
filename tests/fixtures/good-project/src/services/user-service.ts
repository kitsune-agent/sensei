/** User data model */
export interface User {
  id: string;
  name: string;
  email: string;
}

/** Service for user management */
export class UserService {
  private users: Map<string, User> = new Map();

  /** Get a user by ID */
  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  /** Add a new user */
  addUser(user: User): void {
    this.users.set(user.id, user);
  }
}
