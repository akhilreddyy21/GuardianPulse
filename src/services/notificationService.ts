/**
 * guardianPulse Dispatcher Service
 * Handles the logic for notifying emergency contacts via SMS/Data packets.
 */

import { EmergencyContact } from '../types';

export interface DispatchPayload {
  userLocation: { lat: number; lng: number };
  audioSnippet?: string;
  timestamp: string;
  threatLevel: number;
}

class NotificationService {
  /**
   * In a production environment, this would call an /api/dispatch endpoint
   * which would use Twilio or a similar SMS gateway to send real messages.
   */
  async notifyContacts(contacts: EmergencyContact[], payload: DispatchPayload) {
    console.log(`[DISPATCHER] Initiating emergency broadcast to ${contacts.length} guardians...`);
    
    const results = await Promise.all(contacts.map(async (contact) => {
      // Logic simulation for the ideathon
      return new Promise((resolve) => {
        setTimeout(() => {
          console.log(`[DISPATCHER] ALERT SENT TO ${contact.name} (${contact.phone})`);
          console.log(`[MESSAGE CONTENT] Emergency Alert: User at ${payload.userLocation.lat}, ${payload.userLocation.lng} detected in distress. ETA to impact: 0m.`);
          resolve({ success: true, contactId: contact.id });
        }, 1200);
      });
    }));

    return results;
  }
}

export const notificationService = new NotificationService();
