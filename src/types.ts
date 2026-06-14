export type SafetyStatus = 'safe' | 'monitoring' | 'caution' | 'alert';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  type: 'voice' | 'motion' | 'manual' | 'alert';
  confidence: number;
  snippet: string;
  threatDescription: string;
}
