
import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import {
  QrCode, Plus, LogOut, Users, Armchair, CalendarDays,
  Globe, Save, Trash2, CheckCircle, Ticket
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const copy = {
  ar: {
    brand:'VIBna EVENTS',
    subtitle:'إدارة الفعاليات والتذاكر',
    login:'دخول المدير',
    email:'البريد الإلكتروني',
    password:'كلمة المرور',
    enter:'تسجيل الدخول',
    logout:'خروج',
    events:'الفعاليات',
    hall:'تصميم القاعة',
    people:'المشاركون',
    addSeat:'إضافة مقعد',
    save:'حفظ الترتيب',
    stage:'المنصة',
    addPerson:'إضافة مشارك',
    first:'الاسم',
    last:'النسب',
    phone:'الهاتف',
    seat:'رقم المقعد',
    create:'تسجيل المشارك',
    empty:'لا توجد مقاعد بعد. أضف مقعداً للبدء.',
    choose:'اختر فعالية',
    noEvents:'لا توجد فعاليات في قاعدة البيانات.',
    config:'إعداد الاتصال ناقص',
    configText:'أضف رابط Supabase والمفتاح Publishable في ملف .env قبل التشغيل.',
    seatHint:'اسحب المقاعد لتغيير أماكنها. اضغط على مقعد لاختياره.',
    status:'حالة التذكرة',
    valid:'صالحة',
    used:'تم الدخول',
    cancelled:'ملغاة',
    qr:'رمز التذكرة',
    loading:'جار التحميل…',
    loginError:'تعذر تسجيل الدخول أو ليس لديك صلاحية مدير.',
    eventDate:'التاريخ',
    location:'المكان',
    refresh:'تحديث',
    ticket:'التذكرة الإلكترونية',
    name:'الاسم الكامل',
    confirm:'تأكيد الدخول',
    confirmed:'تم تأكيد الدخول',
    notFound:'التذكرة غير موجودة أو رمز QR غير صحيح.',
    back:'العودة إلى التذكرة',
    adminLogin:'دخول المدير',
    phonePrivate:'رقم الهاتف خاص بالمدير',
    alreadyUsed:'تم تسجيل الدخول مسبقاً',
    checkError:'تعذر تأكيد الدخول',
    ticketLoading:'جار تحميل التذكرة…',
    seatNumber:'رقم المقعد',
    event:'الفعالية'
  },
  fr: {
    brand:'VIBna EVENTS',
    subtitle:'Gestion des événements et billets',
    login:'Connexion admin',
    email:'E-mail',
    password:'Mot de passe',
    enter:'Se connecter',
    logout:'Déconnexion',
    events:'Événements',
    hall:'Plan de salle',
    people:'Participants',
    addSeat:'Ajouter une place',
    save:'Enregistrer le plan',
    stage:'SCÈNE',
    addPerson:'Ajouter participant',
    first:'Prénom',
    last:'Nom',
    phone:'Téléphone',
    seat:'N° de place',
    create:'Enregistrer',
    empty:'Aucune place. Ajoutez une place pour commencer.',
    choose:'Choisir un événement',
    noEvents:'Aucun événement dans la base.',
    config:'Configuration manquante',
    configText:'Ajoutez l’URL Supabase et la clé Publishable dans le fichier .env.',
    seatHint:'Faites glisser les places pour les déplacer. Touchez une place pour la sélectionner.',
    status:'Statut du billet',
    valid:'Valide',
    used:'Entrée confirmée',
    cancelled:'Annulé',
    qr:'Code du billet',
    loading:'Chargement…',
    loginError:'Connexion impossible ou compte administrateur non autorisé.',
    eventDate:'Date',
    location:'Lieu',
    refresh:'Actualiser',
    ticket:'Billet électronique',
    name:'Nom complet',
    confirm:'Confirmer l’entrée',
    confirmed:'Entrée confirmée',
    notFound:'Billet introuvable ou code QR incorrect.',
    back:'Retour au billet',
    adminLogin:'Connexion admin',
    phonePrivate:'Téléphone réservé à l’administrateur',
    alreadyUsed:'Entrée déjà enregistrée',
    checkError:'Impossible de confirmer l’entrée',
    ticketLoading:'Chargement du billet…',
    seatNumber:'N° de place',
    event:'Événement'
  }
};

export default function App() {
  const [lang,setLang] = useState('ar');
  const t = copy[lang];
  const rtl = lang === 'ar';

  const ticketToken = new URLSearchParams(window.location.search).get('ticket');

  const [session,setSession] = useState(null);
  const [authorized,setAuthorized] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [events,setEvents] = useState([]);
  const [eventId,setEventId] = useState('');
  const [seats,setSeats] = useState([]);
  const [people,setPeople] = useState([]);
  const [tab,setTab] = useState('hall');
  const [selectedSeat,setSelectedSeat] = useState(null);
  const [dragging,setDragging] = useState(null);
  const [newPerson,setNewPerson] = useState({
    first_name:'',
    last_name:'',
    phone:'',
    seat_number:''
  });

  // بيانات صفحة التذكرة
  const [ticketData,setTicketData] = useState(null);
  const [ticketLoading,setTicketLoading] = useState(false);
  const [ticketError,setTicketError] = useState('');
  const [ticketPhone,setTicketPhone] = useState('');
  const [showTicketAdminLogin,setShowTicketAdminLogin] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({data}) => {
      setSession(data.session);
    });

    const {data:{subscription}} = supabase.auth.onAuthStateChange(
      (_event,s) => setSession(s)
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;

    async function check() {
      setAuthorized(false);

      if (!session || !supabase) return;

      const {data,error:e} = await supabase
        .from('admin_users')
        .select('username')
        .eq('user_id',session.user.id)
        .maybeSingle();

      if (active) {
        setAuthorized(!e && Boolean(data));
        if (e) setError(e.message);
      }
    }

    check();

    return () => {
      active = false;
    };
  }, [session]);

  // تحميل معلومات التذكرة بواسطة QR
  useEffect(() => {
    let active = true;

    async function loadTicket() {
      if (!ticketToken || !supabase) return;

      setTicketLoading(true);
      setTicketError('');
      setTicketData(null);

      const {data,error:e} = await supabase.rpc(
        'get_public_ticket',
        {p_qr_token:ticketToken}
      );

      if (!active) return;

      if (e) {
        setTicketError(e.message);
      } else {
        const result = Array.isArray(data) ? data[0] : data;

        if (result) {
          setTicketData(result);
        } else {
          setTicketError(t.notFound);
        }
      }

      setTicketLoading(false);
    }

    loadTicket();

    return () => {
      active = false;
    };
  }, [ticketToken]);

  // الهاتف يظهر للمدير فقط
  useEffect(() => {
    let active = true;

    async function loadPrivatePhone() {
      setTicketPhone('');

      if (!ticketToken || !authorized || !supabase) return;

      const {data,error:e} = await supabase
        .from('participants')
        .select('phone')
        .eq('qr_token',ticketToken)
        .maybeSingle();

      if (active && !e && data) {
        setTicketPhone(data.phone || '');
      }
    }

    loadPrivatePhone();

    return () => {
      active = false;
    };
  }, [ticketToken,authorized]);

  useEffect(() => {
    if (authorized) loadEvents();
  }, [authorized]);

  useEffect(() => {
    if (authorized && eventId) {
      loadSeats();
      loadPeople();
    }
  }, [authorized,eventId]);

  async function loadEvents() {
    setBusy(true);
    setError('');

    const {data,error:e} = await supabase
      .from('events')
      .select('id,name,event_date,location')
      .order('id');

    if (e) {
      setError(e.message);
    } else {
      setEvents(data || []);
      if (data?.length) {
        setEventId(String(data[data.length-1].id));
      }
    }

    setBusy(false);
  }

  async function loadSeats() {
    const {data,error:e} = await supabase
      .from('seats')
      .select('*')
      .eq('event_id',Number(eventId))
      .order('seat_number');

    if (e) setError(e.message);
    else setSeats(data || []);
  }

  async function loadPeople() {
    const {data,error:e} = await supabase
      .from('participants')
      .select('id,first_name,last_name,seat_number,qr_token,checked_in,ticket_status,created_at')
      .eq('event_id',Number(eventId))
      .order('created_at',{ascending:false});

    if (e) setError(e.message);
    else setPeople(data || []);
  }

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setError('');

    const form = new FormData(e.currentTarget);

    const {error:e2} = await supabase.auth.signInWithPassword({
      email:form.get('email'),
      password:form.get('password')
    });

    if (e2) setError(e2.message);

    setBusy(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    setAuthorized(false);
  }

  async function confirmTicketEntry() {
    if (!ticketToken || !authorized) return;

    setBusy(true);
    setTicketError('');

    const {data,error:e} = await supabase.rpc(
      'confirm_checkin',
      {p_qr_token:ticketToken}
    );

    if (e) {
      setTicketError(e.message);
    } else if (data === true) {
      const {data:newData,error:loadError} = await supabase.rpc(
        'get_public_ticket',
        {p_qr_token:ticketToken}
      );

      if (loadError) {
        setTicketError(loadError.message);
      } else {
        const result = Array.isArray(newData) ? newData[0] : newData;
        if (result) setTicketData(result);
      }
    } else {
      setTicketError(t.alreadyUsed);
      const {data:newData} = await supabase.rpc(
        'get_public_ticket',
        {p_qr_token:ticketToken}
      );
      const result = Array.isArray(newData) ? newData[0] : newData;
      if (result) setTicketData(result);
    }

    setBusy(false);
  }


async function addSeat() {
  const usedNumbers = new Set(
    seats.map(s => Number(s.seat_number))
  );

  let next = 1;

  while (usedNumbers.has(next)) {
    next++;
  }

  const { error: e } = await supabase
    .from('seats')
    .insert({
      event_id: Number(eventId),
      seat_number: next,
      position_x: 80 + (seats.length % 6) * 85,
      position_y: 80 + Math.floor(seats.length / 6) * 85,
      is_active: true
    });

  if (e) {
    setError(e.message);
  } else {
    setSelectedSeat(next);
    loadSeats();
  }
}


  function startDrag(e,seat) {
    const rect = e.currentTarget.parentElement.getBoundingClientRect();

    setDragging({
      number:seat.seat_number,
      dx:e.clientX-rect.left-Number(seat.position_x),
      dy:e.clientY-rect.top-Number(seat.position_y)
    });

    setSelectedSeat(seat.seat_number);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveDrag(e) {
    if (!dragging) return;

    const rect = e.currentTarget.getBoundingClientRect();

    const x = Math.max(
      8,
      Math.min(rect.width-58,e.clientX-rect.left-dragging.dx)
    );

    const y = Math.max(
      8,
      Math.min(rect.height-58,e.clientY-rect.top-dragging.dy)
    );

    setSeats(prev=>prev.map(s=>
      s.seat_number===dragging.number
        ? {...s,position_x:x,position_y:y}
        : s
    ));
  }

  async function endDrag() {
    if (!dragging) return;

    const s = seats.find(x=>x.seat_number===dragging.number);

    if (s) {
      const {error:e} = await supabase
        .from('seats')
        .update({
          position_x:s.position_x,
          position_y:s.position_y
        })
        .eq('event_id',Number(eventId))
        .eq('seat_number',s.seat_number);

      if (e) setError(e.message);
    }

    setDragging(null);
  }

  async function saveLayout() {
    setBusy(true);

    for (const s of seats) {
      const {error:e} = await supabase
        .from('seats')
        .update({
          position_x:s.position_x,
          position_y:s.position_y
        })
        .eq('event_id',Number(eventId))
        .eq('seat_number',s.seat_number);

      if (e) {
        setError(e.message);
        break;
      }
    }

    setBusy(false);
    loadSeats();
  }

  
async function deleteSeat(number) {
  setError('');

  // إلغاء تذكرة المشارك وفصل المقعد عنه
  const { error: updateError } = await supabase
    .from('participants')
    .update({
      ticket_status: 'cancelled',
      seat_number: null
    })
    .eq('event_id', Number(eventId))
    .eq('seat_number', Number(number))
    .eq('ticket_status', 'valid');

  if (updateError) {
    setError(updateError.message);
    return;
  }

  // حذف المقعد
  const { error: deleteError } = await supabase
    .from('seats')
    .delete()
    .eq('event_id', Number(eventId))
    .eq('seat_number', Number(number));

  if (deleteError) {
    setError(deleteError.message);
    return;
  }

  setSelectedSeat(null);
  await loadSeats();
  await loadPeople();
}


  async function createPerson(e) {
    e.preventDefault();
    setError('');

    const seat = Number(newPerson.seat_number);

    if (!seats.some(s=>
      Number(s.seat_number)===seat && s.is_active
    )) {
      setError('رقم المقعد غير موجود أو غير نشط.');
      return;
    }

    const {error:e2} = await supabase
      .from('participants')
      .insert({
        ...newPerson,
        event_id:Number(eventId),
        seat_number:seat
      });

    if (e2) {
      setError(e2.message);
    } else {
      setNewPerson({
        first_name:'',
        last_name:'',
        phone:'',
        seat_number:''
      });
      loadPeople();
    }
  }

  // صفحة التذكرة العامة
  if (ticketToken && !showTicketAdminLogin) {
    if (ticketLoading) {
      return (
        <main className="center" dir={rtl?'rtl':'ltr'}>
          <div className="panel">{t.ticketLoading}</div>
        </main>
      );
    }

    return (
      <main className="center" dir={rtl?'rtl':'ltr'}>
        <section className="panel" style={{
          width:'min(92%,480px)',
          margin:'20px auto',
          textAlign:'center'
        }}>
          <div className="brand-mark">V</div>

          <h1>{t.brand}</h1>
          <h2>{t.ticket}</h2>

          <button
            type="button"
            className="lang"
            onClick={()=>setLang(lang==='ar'?'fr':'ar')}
          >
            <Globe size={16}/>
            {lang==='ar'?'Français':'العربية'}
          </button>

          {ticketError && (
            <p className="error">{ticketError}</p>
          )}

          {ticketData && (
            <>
              <div style={{
                padding:'18px',
                marginTop:'15px',
                border:'1px solid #ddd',
                borderRadius:'14px',
                textAlign:rtl?'right':'left'
              }}>
                <h2 style={{textAlign:'center'}}>
                  {ticketData.event_name}
                </h2>

                <p>
                  <strong>{t.name}:</strong>{' '}
                  {ticketData.first_name} {ticketData.last_name}
                </p>

                <p>
                  <strong>{t.seatNumber}:</strong>{' '}
                  {ticketData.seat_number}
                </p>

                <p>
                  <strong>{t.eventDate}:</strong>{' '}
                  {ticketData.event_date
                    ? new Date(ticketData.event_date).toLocaleString(
                        lang==='ar'?'ar-MA':'fr-FR'
                      )
                    : '-'}
                </p>

                <p>
                  <strong>{t.location}:</strong>{' '}
                  {ticketData.event_location || '-'}
                </p>

                <p>
                  <strong>{t.status}:</strong>{' '}
                  {ticketData.ticket_status==='cancelled'
                    ? t.cancelled
                    : t.valid}
                </p>

                <p>
                  <strong>{t.status}:</strong>{' '}
                  {ticketData.checked_in
                    ? t.used
                    : t.valid}
                </p>

                {authorized && (
                  <p>
                    <strong>{t.phone}:</strong>{' '}
                    {ticketPhone || '-'}
                  </p>
                )}
              </div>

              {authorized && ticketData.ticket_status==='valid' && (
                <button
                  className="primary"
                  style={{marginTop:'18px'}}
                  disabled={busy || ticketData.checked_in}
                  onClick={confirmTicketEntry}
                >
                  <CheckCircle size={18}/>
                  {ticketData.checked_in
                    ? t.confirmed
                    : t.confirm}
                </button>
              )}

              {ticketData.checked_in && (
                <p style={{marginTop:'15px'}}>
                  <CheckCircle size={18}/>
                  {t.confirmed}
                </p>
              )}

              {!authorized && (
                <button
                  className="ghost"
                  style={{marginTop:'18px'}}
                  onClick={()=>setShowTicketAdminLogin(true)}
                >
                  {t.adminLogin}
                </button>
              )}

              {!authorized && (
                <p style={{fontSize:'12px',opacity:0.7}}>
                  {t.phonePrivate}
                </p>
              )}
            </>
          )}

          {!ticketData && !ticketLoading && (
            <p>{ticketError || t.notFound}</p>
          )}
        </section>
      </main>
    );
  }

  if (!supabaseConfigured) {
    return (
      <main className="center">
        <div className="panel">
          <h1>VIBna EVENTS</h1>
          <h2>{t.config}</h2>
          <p>{t.configText}</p>
          <code>.env.example → .env</code>
        </div>
      </main>
    );
  }

  if (!session || !authorized) {
    return (
      <main className="center" dir={rtl?'rtl':'ltr'}>
        <form className="login panel" onSubmit={login}>
          <div className="brand-mark">V</div>
          <h1>{t.brand}</h1>
          <p>{t.subtitle}</p>

          <button
            type="button"
            className="lang"
            onClick={()=>setLang(lang==='ar'?'fr':'ar')}
          >
            <Globe size={16}/>
            {lang==='ar'?'Français':'العربية'}
          </button>

          <label>
            {t.email}
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
            />
          </label>

          <label>
            {t.password}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>

          <button className="primary" disabled={busy}>
            {busy?t.loading:t.enter}
          </button>

          {error && <p className="error">{error}</p>}

          {ticketToken && (
            <button
              type="button"
              className="ghost"
              onClick={()=>setShowTicketAdminLogin(false)}
            >
              {t.back}
            </button>
          )}
        </form>
      </main>
    );
  }

  const current = events.find(e=>String(e.id)===eventId);

  const occupied = new Set(
    people
      .filter(p=>p.ticket_status==='valid')
      .map(p=>Number(p.seat_number))
  );

  return (
    <main dir={rtl?'rtl':'ltr'} className="app">
      <header>
        <div>
          <div className="brand-mark small">V</div>
          <div>
            <strong>{t.brand}</strong>
            <small>{t.subtitle}</small>
          </div>
        </div>

        <div className="header-actions">
          <button
            className="ghost"
            onClick={()=>setLang(lang==='ar'?'fr':'ar')}
          >
            <Globe size={17}/>
            {lang==='ar'?'FR':'ع'}
          </button>

          <button className="ghost" onClick={logout}>
            <LogOut size={17}/>
            {t.logout}
          </button>
        </div>
      </header>

      <section className="welcome">
        <div>
          <span className="eyebrow">ADMIN PANEL</span>
          <h1>{current?.name || t.events}</h1>
          <p>
            {current?.location || ''}{' '}
            {current?.event_date
              ? `• ${new Date(current.event_date).toLocaleString()}`
              : ''}
          </p>
        </div>

        <select
          value={eventId}
          onChange={e=>setEventId(e.target.value)}
          aria-label={t.choose}
        >
          {events.map(ev=>(
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>
      </section>

      <nav>
        <button
          className={tab==='hall'?'active':''}
          onClick={()=>setTab('hall')}
        >
          <Armchair size={17}/>
          {t.hall}
        </button>

        <button
          className={tab==='people'?'active':''}
          onClick={()=>setTab('people')}
        >
          <Users size={17}/>
          {t.people}
        </button>

        <button onClick={()=>{
          loadEvents();
          if (eventId) {
            loadSeats();
            loadPeople();
          }
        }}>
          <CalendarDays size={17}/>
          {t.refresh}
        </button>
      </nav>

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={()=>setError('')}>×</button>
        </div>
      )}

      {tab==='hall' && (
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>{t.hall}</h2>
              <p>{t.seatHint}</p>
            </div>

            <div className="tools">
              <button onClick={addSeat}>
                <Plus size={17}/>
                {t.addSeat}
              </button>

              <button
                className="primary"
                onClick={saveLayout}
                disabled={busy}
              >
                <Save size={17}/>
                {t.save}
              </button>
            </div>
          </div>

          <div className="stage">{t.stage}</div>

          <div
            className="hall"
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {seats.map(s=>(
              <button
                key={s.seat_number}
                className={`seat ${
                  occupied.has(Number(s.seat_number))?'occupied':''
                } ${
                  selectedSeat===s.seat_number?'selected':''
                }`}
                style={{
                  left:s.position_x,
                  top:s.position_y
                }}
                onPointerDown={e=>startDrag(e,s)}
                onClick={()=>setSelectedSeat(s.seat_number)}
                title={`Seat ${s.seat_number}`}
              >
                <Armchair size={16}/>
                <b>{s.seat_number}</b>
              </button>
            ))}

            {!seats.length && (
              <div className="empty">{t.empty}</div>
            )}
          </div>

          {selectedSeat!==null && (
            <div className="selected-row">
              <span>
                #{selectedSeat}{' '}
                {occupied.has(Number(selectedSeat))
                  ? '• '+t.used
                  : '• '+t.valid}
              </span>

              <button
                className="danger"
                onClick={()=>deleteSeat(selectedSeat)}
              >
                <Trash2 size={16}/>
                حذف المقعد
              </button>
            </div>
          )}

          <div className="legend">
            <span><i className="dot free"/> فارغ</span>
            <span><i className="dot busy"/> محجوز</span>
            <span><i className="dot chosen"/> محدد</span>
          </div>
        </section>
      )}

      {tab==='people' && (
        <section className="panel">
          <h2>{t.people}</h2>

          <form className="person-form" onSubmit={createPerson}>
            <input
              placeholder={t.first}
              required
              value={newPerson.first_name}
              onChange={e=>setNewPerson({
                ...newPerson,
                first_name:e.target.value
              })}
            />

            <input
              placeholder={t.last}
              required
              value={newPerson.last_name}
              onChange={e=>setNewPerson({
                ...newPerson,
                last_name:e.target.value
              })}
            />

            <input
              placeholder={t.phone}
              value={newPerson.phone}
              onChange={e=>setNewPerson({
                ...newPerson,
                phone:e.target.value
              })}
            />

            <input
              placeholder={t.seat}
              type="number"
              min="1"
              required
              value={newPerson.seat_number}
              onChange={e=>setNewPerson({
                ...newPerson,
                seat_number:e.target.value
              })}
            />

            <button className="primary">
              <Plus size={17}/>
              {t.create}
            </button>
          </form>

          <div className="people-list">
            {people.map(p=>(
              <article className="person" key={p.id}>
                <div>
                  <b>{p.first_name} {p.last_name}</b>
                  <small>
                    #{p.seat_number} · {
                      p.ticket_status==='cancelled'
                        ? t.cancelled
                        : p.checked_in
                          ? t.used
                          : t.valid
                    }
                  </small>
                </div>

                <details>
                  <summary>
                    <QrCode size={18}/>
                    {t.qr}
                  </summary>

                  <QRCodeSVG
                    value={`${window.location.origin}/?ticket=${encodeURIComponent(p.qr_token)}`}
                    size={200}
                  />

                  <code style={{wordBreak:'break-all'}}>
  {`${window.location.origin}/?ticket=${p.qr_token}`}
</code>
                </details>
              </article>
            ))}
          </div>
        </section>
      )}

      {!events.length && (
        <div className="panel">{t.noEvents}</div>
      )}

      <footer>
        VIBna EVENTS · {new Date().getFullYear()}
      </footer>
    </main>
  );
}
