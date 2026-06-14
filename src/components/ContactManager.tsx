import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlus, Phone, ShieldCheck, MapPin, X, Plus } from 'lucide-react';
import { EmergencyContact } from '../types';

interface Props {
  contacts: EmergencyContact[];
  onAdd: (contact: EmergencyContact) => void;
  onRemove: (id: string) => void;
}

export default function ContactManager({ contacts, onAdd, onRemove }: Props) {
  const [isAdding, setIsAdding] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: '' });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.name || !newContact.phone) return;
    
    const contact: EmergencyContact = {
      id: Math.random().toString(36).substr(2, 9),
      ...newContact
    };
    
    onAdd(contact);
    setNewContact({ name: '', phone: '', relation: '' });
    setIsAdding(false);
  };

  return (
    <section className="py-12 md:py-24 px-4 md:px-6 max-w-7xl mx-auto">
      <div className="grid lg:grid-cols-3 gap-8 md:gap-12">
        <div className="lg:col-span-1">
          <div className="inline-block px-3 py-1 rounded-full border border-white/20 text-[10px] font-mono uppercase tracking-widest opacity-60 mb-6">
            Dispatch Registry
          </div>
          <h2 className="text-3xl md:text-4xl font-light leading-tight mb-6">
            Your trusted <br className="hidden md:block" />
            <span className="italic opacity-60">Circle of Care.</span>
          </h2>
          <p className="opacity-50 font-light text-sm leading-relaxed mb-8 max-w-md">
            When GuardianPulse detects a threat, these individuals receive 
            your real-time location and a recording of the incident audio.
          </p>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest border-b-2 border-white pb-1 hover:text-brand-danger hover:border-brand-danger transition-all"
          >
            <UserPlus size={16} />
            Add Emergency Contact
          </button>
        </div>

        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 md:gap-6">
          <AnimatePresence>
            {contacts.map((contact, i) => (
              <motion.div
                key={contact.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: i * 0.1 }}
                className="glass-card rounded-[24px] md:rounded-[32px] p-6 md:p-8 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between mb-8">
                  <div>
                    <h3 className="text-lg md:text-xl font-medium mb-1">{contact.name}</h3>
                    <div className="text-[10px] uppercase tracking-widest opacity-40 font-bold">{contact.relation}</div>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                      <Phone size={18} className="opacity-60" />
                    </div>
                    <button 
                      onClick={() => onRemove(contact.id)}
                      className="w-10 h-10 rounded-full bg-brand-danger/10 text-brand-danger flex items-center justify-center hover:bg-brand-danger hover:text-white transition-all shadow-sm"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs opacity-60">
                    <ShieldCheck size={14} className="text-green-500" />
                    Authorized for Dispatch
                  </div>
                  <div className="flex items-center gap-3 text-xs opacity-60">
                    <MapPin size={14} className="text-blue-500" />
                    GPS Tracking Enabled
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          <div 
            onClick={() => setIsAdding(true)}
            className="glass-card rounded-[24px] md:rounded-[32px] p-8 border-dashed border-white/20 flex items-center justify-center text-center group cursor-pointer hover:bg-white/5 transition-all min-h-[160px]"
          >
            <div>
              <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-brand-danger group-hover:border-brand-danger transition-all">
                <Plus size={20} className="opacity-40 group-hover:opacity-100" />
              </div>
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-30 mt-2">New Contact</div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card w-full max-w-sm rounded-[32px] p-8 relative z-10 border border-white/10"
            >
              <button 
                onClick={() => setIsAdding(false)}
                className="absolute top-6 right-6 opacity-40 hover:opacity-100"
              >
                <X size={20} />
              </button>
              
              <h3 className="text-xl font-medium mb-8">New Guardian</h3>
              
              <form onSubmit={handleAdd} className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest opacity-30 mb-2 block">Name</label>
                    <input 
                      type="text" 
                      value={newContact.name}
                      onChange={e => setNewContact({...newContact, name: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-white/20"
                      placeholder="Full Name"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest opacity-30 mb-2 block">Relation</label>
                    <input 
                      type="text" 
                      value={newContact.relation}
                      onChange={e => setNewContact({...newContact, relation: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-white/20"
                      placeholder="e.g. Partner, Parent"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest opacity-30 mb-2 block">Phone Number</label>
                    <input 
                      type="tel" 
                      value={newContact.phone}
                      onChange={e => setNewContact({...newContact, phone: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-white/20"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>
                
                <button 
                  type="submit"
                  className="w-full py-4 bg-white text-black rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-white/90 transition-all"
                >
                  Verify & Register
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
