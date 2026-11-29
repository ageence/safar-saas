"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Moon,
  Users,
  BedDouble,
  BusFront,
  ShieldCheck,
  UserPlus,
  Link as LinkIcon,
  X,
} from "lucide-react";
import {
  addRoomToProgram,
  addBusToProgram,
  addPilgrimToProgram,
} from "@/app/actions/omra";

export function OmraDetailClient({ program, clients }: { program: any; clients: any[] }) {
  const router = useRouter();
  const [modal, setModal] = useState<"pilgrim" | "room" | "bus" | null>(null);
  const [loading, setLoading] = useState(false);

  // Form Pèlerin
  const [clientId, setClientId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [busId, setBusId] = useState("");
  const [mahramId, setMahramId] = useState("");
  const [relationType, setRelationType] = useState("Épouse");

  // Form Chambre
  const [hotelName, setHotelName] = useState("");
  const [city, setCity] = useState("MAKKAH");
  const [roomType, setRoomType] = useState("QUADRUPLE");
  const [roomNumber, setRoomNumber] = useState("");

  // Form Bus
  const [busName, setBusName] = useState("");
  const [busCapacity, setBusCapacity] = useState(49);

  // Vrais calculs
  const totalPilgrims = program.bookings.length;
  const totalBeds = program.rooms.reduce((acc: number, r: any) => acc + r.capacity, 0);
  const reservedBeds = program.bookings.filter((b: any) => b.room).length;
  const totalBusSeats = program.buses.reduce((acc: number, b: any) => acc + b.capacity, 0);
  const reservedBusSeats = program.bookings.filter((b: any) => b.bus).length;

  const handleAddPilgrim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    setLoading(true);
    const res = await addPilgrimToProgram(program.id, {
      clientId,
      roomId: roomId || undefined,
      busId: busId || undefined,
      mahramId: mahramId || undefined,
      relationType,
    });
    setLoading(false);
    if (res.success) {
      setModal(null);
      setClientId("");
      setRoomId("");
      setBusId("");
      setMahramId("");
      router.refresh();
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelName) return;
    setLoading(true);
    const res = await addRoomToProgram(program.id, {
      hotelName,
      city,
      type: roomType,
      roomNumber,
    });
    setLoading(false);
    if (res.success) {
      setModal(null);
      setHotelName("");
      setRoomNumber("");
      router.refresh();
    }
  };

  const handleAddBus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!busName) return;
    setLoading(true);
    const res = await addBusToProgram(program.id, busName, busCapacity);
    setLoading(false);
    if (res.success) {
      setModal(null);
      setBusName("");
      setBusCapacity(49);
      router.refresh();
    }
  };

  return (
    <div className="max-w-7xl mx-auto font-sans text-slate-800 space-y-8 pb-20">
      {/* HEADER LUXE OMRA */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6 border border-slate-800">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-[80px]" />

        <div className="relative z-10 flex items-center gap-6">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-500/30 p-1">
            <div className="w-full h-full border-2 border-emerald-300/50 rounded-2xl flex items-center justify-center">
              <Moon className="w-8 h-8 text-white fill-white/20" />
            </div>
          </div>
          <div>
            <div className="text-emerald-400 font-bold text-sm tracking-widest uppercase mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Programme Omra
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              {program.title}
            </h1>
            <p className="text-slate-400 mt-2 font-medium">
              Départ :{" "}
              <span className="text-amber-400">
                {new Date(program.departureDate).toLocaleDateString("fr-FR")}
              </span>
              <span className="mx-2">•</span>
              Retour :{" "}
              <span className="text-amber-400">
                {new Date(program.returnDate).toLocaleDateString("fr-FR")}
              </span>
            </p>
          </div>
        </div>

        <div className="relative z-10 flex gap-3">
          <button
            onClick={() => setModal("pilgrim")}
            className="px-6 py-3 bg-white text-slate-900 font-black rounded-xl hover:bg-slate-100 transition-all flex items-center gap-2 shadow-lg"
          >
            <UserPlus className="w-5 h-5" /> Ajouter Pèlerin
          </button>
        </div>
      </div>

      {/* STATISTIQUES EN TEMPS RÉEL */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Pèlerins</p>
            <p className="text-3xl font-black text-slate-800">{totalPilgrims}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
            <BedDouble className="w-7 h-7" />
          </div>
          <div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Lits Réservés</p>
            <p className="text-3xl font-black text-slate-800">
              <span className="text-emerald-600">{reservedBeds}</span> / {totalBeds}
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
            <BusFront className="w-7 h-7" />
          </div>
          <div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Sièges Bus</p>
            <p className="text-3xl font-black text-slate-800">
              <span className="text-amber-600">{reservedBusSeats}</span> / {totalBusSeats}
            </p>
          </div>
        </div>
      </div>

      {/* ZONE DE GESTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LISTE DES PÈLERINS */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" /> Liste des Pèlerins
          </h3>

          {program.bookings.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">Aucun pèlerin inscrit pour le moment.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {program.bookings.map((booking: any) => (
                <div
                  key={booking.id}
                  className="p-4 border border-slate-200 rounded-2xl flex flex-wrap justify-between items-center gap-3 hover:border-indigo-300 transition-colors"
                >
                  <div>
                    <h4 className="font-black text-slate-800">
                      {booking.client.firstName} {booking.client.lastName}
                    </h4>
                    <p className="text-xs text-slate-400 font-bold">{booking.client.phone}</p>
                    {booking.mahram && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md mt-1 w-max">
                        <LinkIcon className="w-3 h-3" /> Mahram: {booking.mahram.firstName}{" "}
                        {booking.mahram.lastName} ({booking.relationType})
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 font-bold text-xs rounded-lg flex items-center gap-1">
                      <BedDouble className="w-3 h-3" />{" "}
                      {booking.room ? `${booking.room.hotelName} (${booking.room.type})` : "Sans chambre"}
                    </span>
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 font-bold text-xs rounded-lg flex items-center gap-1">
                      <BusFront className="w-3 h-3" />{" "}
                      {booking.bus ? booking.bus.name : "Sans bus"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* COLONNE DROITE : CHAMBRES & BUS */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-emerald-500" /> Chambres
              </h3>
              <button
                onClick={() => setModal("room")}
                className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full hover:bg-emerald-100"
              >
                + Ajouter
              </button>
            </div>
            {program.rooms.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Aucune chambre configurée.</p>
            ) : (
              <div className="space-y-3">
                {program.rooms.map((room: any) => (
                  <div
                    key={room.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-sm">
                        {room.hotelName} • {room.city}
                      </div>
                      <div className="text-xs text-slate-500">
                        {room.type} {room.roomNumber ? `(Ch. ${room.roomNumber})` : ""}
                      </div>
                    </div>
                    <span className="text-xs font-black bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                      {room.occupied}/{room.capacity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <BusFront className="w-5 h-5 text-amber-500" /> Bus & Transport
              </h3>
              <button
                onClick={() => setModal("bus")}
                className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full hover:bg-amber-100"
              >
                + Ajouter
              </button>
            </div>
            {program.buses.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Aucun bus configuré.</p>
            ) : (
              <div className="space-y-3">
                {program.buses.map((bus: any) => (
                  <div
                    key={bus.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center"
                  >
                    <span className="font-bold text-slate-800 text-sm">{bus.name}</span>
                    <span className="text-xs font-black bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                      {bus.occupied}/{bus.capacity} places
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL AJOUT PÈLERIN */}
      {modal === "pilgrim" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">Inscrire un Pèlerin</h3>
              <button onClick={() => setModal(null)} className="p-2 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPilgrim} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">Client</label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="">Sélectionner un client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Chambre</label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucune</option>
                    {program.rooms.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.hotelName} - {r.type} ({r.occupied}/{r.capacity})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Bus</label>
                  <select
                    value={busId}
                    onChange={(e) => setBusId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucun</option>
                    {program.buses.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.occupied}/{b.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Mahram (Optionnel)
                  </label>
                  <select
                    value={mahramId}
                    onChange={(e) => setMahramId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    <option value="">Aucun</option>
                    {program.bookings.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.client.firstName} {b.client.lastName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Lien</label>
                  <select
                    value={relationType}
                    onChange={(e) => setRelationType(e.target.value)}
                    disabled={!mahramId}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold disabled:opacity-50"
                  >
                    <option value="Épouse">Épouse</option>
                    <option value="Mère">Mère</option>
                    <option value="Fille">Fille</option>
                    <option value="Sœur">Sœur</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-slate-900 hover:bg-emerald-600 text-white font-black rounded-xl transition-colors"
              >
                {loading ? "Enregistrement..." : "Confirmer l'inscription"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT CHAMBRE */}
      {modal === "room" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">Ajouter une Chambre</h3>
              <button onClick={() => setModal(null)} className="p-2 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddRoom} className="space-y-4">
              <input
                required
                placeholder="Nom de l'hôtel (Ex: Swissotel Makkah)"
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="MAKKAH">Makkah</option>
                  <option value="MADINAH">Madinah</option>
                </select>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                >
                  <option value="SINGLE">Single (1)</option>
                  <option value="DOUBLE">Double (2)</option>
                  <option value="TRIPLE">Triple (3)</option>
                  <option value="QUADRUPLE">Quadruple (4)</option>
                </select>
              </div>
              <input
                placeholder="N° de chambre (Optionnel)"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl"
              >
                {loading ? "Ajout..." : "Ajouter la chambre"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AJOUT BUS */}
      {modal === "bus" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900">Ajouter un Bus</h3>
              <button onClick={() => setModal(null)} className="p-2 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddBus} className="space-y-4">
              <input
                required
                placeholder="Nom du bus (Ex: Bus 1 - VIP)"
                value={busName}
                onChange={(e) => setBusName(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <input
                required
                type="number"
                min={1}
                max={80}
                value={busCapacity}
                onChange={(e) => setBusCapacity(Number(e.target.value))}
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl"
              >
                {loading ? "Ajout..." : "Ajouter le bus"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}