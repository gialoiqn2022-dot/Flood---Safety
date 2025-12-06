import React, { useState } from 'react';
import { Phone, Siren, User, Users, ChevronRight, Ambulance, ShieldAlert, Flame, Trash2, PlusCircle, X } from 'lucide-react';
import { Contact } from '../types';

interface ContactsPageProps {
  contacts: Contact[];
  onAddContact: (contact: Contact) => void;
  onDeleteContact: (id: string) => void;
}

const ContactsPage: React.FC<ContactsPageProps> = ({ contacts, onAddContact, onDeleteContact }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', number: '', relation: '' });

  const emergencyCalls = [
    { 
        number: '113', 
        label: 'Cảnh Sát', 
        color: 'from-blue-600 to-indigo-700', 
        shadow: 'shadow-blue-900/40',
        icon: <ShieldAlert size={28} className="text-white"/>
    },
    { 
        number: '114', 
        label: 'Cứu Hỏa / Cứu Nạn', 
        color: 'from-red-600 to-rose-700', 
        shadow: 'shadow-red-900/40',
        icon: <Flame size={28} className="text-white"/>
    },
    { 
        number: '115', 
        label: 'Cấp Cứu', 
        color: 'from-emerald-600 to-teal-700', 
        shadow: 'shadow-emerald-900/40',
        icon: <Ambulance size={28} className="text-white"/>
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if(newContact.name && newContact.number) {
          onAddContact({
              id: Date.now().toString(),
              ...newContact
          });
          setNewContact({ name: '', number: '', relation: '' });
          setShowAddForm(false);
      }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
      <h2 className="text-xl font-bold flex items-center gap-2 text-white/90 uppercase tracking-wider">
        <Phone className="w-5 h-5 text-red-500" /> Khẩn Cấp
      </h2>

      <div className="grid grid-cols-1 gap-5">
        {emergencyCalls.map((item) => (
          <a
            key={item.number}
            href={`tel:${item.number}`}
            className={`group relative overflow-hidden bg-gradient-to-r ${item.color} p-5 rounded-3xl flex items-center justify-between shadow-2xl ${item.shadow} active:scale-[0.98] transition-all border border-white/10`}
          >
            <div className="absolute -right-6 -bottom-6 opacity-20 transform rotate-12 scale-150 group-hover:scale-175 transition-transform duration-500">
                {item.icon}
            </div>

            <div className="flex items-center gap-5 relative z-10">
              <div className="bg-white/20 p-3.5 rounded-2xl text-white backdrop-blur-md shadow-inner border border-white/20">
                {item.icon}
              </div>
              <div className="text-left">
                <div className="text-4xl font-black text-white leading-none tracking-tighter drop-shadow-md">{item.number}</div>
                <div className="text-white/90 text-sm font-bold mt-1 tracking-wide opacity-90">{item.label}</div>
              </div>
            </div>
            <div className="bg-white text-slate-900 text-xs font-black px-4 py-2.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-lg transform group-hover:translate-x-1 transition-transform">
              <Phone size={12} className="fill-current"/> Gọi
            </div>
          </a>
        ))}
      </div>

      <div className="bg-slate-800/40 rounded-3xl p-6 border border-white/5 backdrop-blur-md">
        <h3 className="text-slate-400 text-[10px] font-bold uppercase mb-5 flex items-center gap-2 tracking-[0.2em]">
            <Users size={14}/> Danh bạ thân nhân
        </h3>
        
        <div className="space-y-4">
          {contacts.map((contact) => (
            <div key={contact.id} className="flex items-center justify-between group p-2 hover:bg-white/5 rounded-xl transition-colors">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-700/50 rounded-full flex items-center justify-center text-slate-300 group-hover:bg-slate-600 transition-colors border border-white/5">
                    <User size={20} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-200 text-lg">{contact.name}</div>
                    <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">{contact.relation} • {contact.number}</div>
                  </div>
               </div>
               <div className="flex items-center gap-2">
                   <a 
                    href={`tel:${contact.number}`}
                    className="bg-green-600/20 hover:bg-green-600 text-green-400 hover:text-white p-2.5 rounded-full transition-all"
                   >
                     <Phone size={18} />
                   </a>
                   <button 
                    onClick={() => onDeleteContact(contact.id)}
                    className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white p-2.5 rounded-full transition-all"
                   >
                     <Trash2 size={18} />
                   </button>
               </div>
            </div>
          ))}
        </div>

        <button 
            onClick={() => setShowAddForm(true)}
            className="w-full mt-6 py-4 border border-dashed border-slate-600 rounded-2xl text-slate-400 text-sm font-bold hover:bg-slate-800/50 transition-colors uppercase tracking-wide flex items-center justify-center gap-2"
        >
            <PlusCircle size={16}/> Thêm liên hệ mới
        </button>
      </div>

      {/* Add Contact Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-800 rounded-3xl p-6 w-full max-w-sm border border-slate-700 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white uppercase">Thêm liên hệ</h3>
                    <button onClick={() => setShowAddForm(false)}><X className="text-slate-400"/></button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-xs text-slate-400 font-bold uppercase ml-1">Tên</label>
                        <input 
                            required
                            type="text" 
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                            value={newContact.name}
                            onChange={e => setNewContact({...newContact, name: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-400 font-bold uppercase ml-1">Số điện thoại</label>
                        <input 
                            required
                            type="tel" 
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                            value={newContact.number}
                            onChange={e => setNewContact({...newContact, number: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-xs text-slate-400 font-bold uppercase ml-1">Quan hệ (Vd: Bố, Mẹ)</label>
                        <input 
                            type="text" 
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                            value={newContact.relation}
                            onChange={e => setNewContact({...newContact, relation: e.target.value})}
                        />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl mt-4">
                        Lưu liên hệ
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default ContactsPage;