
import { User } from './path-to-your-user-entity-or-interface'; 

declare global {
  namespace Express {
    interface Request {
      user?: User; 
    }
  }
}
