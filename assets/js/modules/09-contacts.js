const CONTACT_BOOK_STORAGE_KEY = 'bliss98_contacts_book_v1';
const CONTACT_BOOK_DATA_VERSION = 2;
const contactBookUi = {
  selectedId:null,
  view:'all',
  layout:'list',
  search:'',
  editingId:null,
  draft:null,
};

function contactBookText(pt, en){
  return state.lang === 'pt' ? pt : en;
}

function createArtistContactRecords(){
  return [
    {
      id:'diev', firstName:'DIEV', organization:'', phoneLabel:'main', phone:'', email:'die.versonbusiness@gmail.com', emailLabel:'business',
      website:'', instagram:'https://www.instagram.com/die.verson/', x:'https://x.com/DIE_VERSON',
      street:'', city:'', region:'', postal:'', country:'', note:'Music, Designer, Video', favorite:true,
    },
    {
      id:'artist-yasmin', firstName:'Yasmin', organization:'', phoneLabel:'main', phone:'', email:'', emailLabel:'work',
      website:'', instagram:'https://www.instagram.com/yasminsaccol/', x:'',
      street:'', city:'', region:'', postal:'', country:'', note:'Fashion, Video', favorite:false,
    },
    {
      id:'artist-rafa', firstName:'Rafa', organization:'', phoneLabel:'main', phone:'', email:'', emailLabel:'work',
      website:'', instagram:'https://www.instagram.com/rafacamponogara/', x:'',
      street:'', city:'', region:'', postal:'', country:'', note:'Tattoo', favorite:false,
    },
    {
      id:'artist-raffz', firstName:'Raffz', organization:'', phoneLabel:'main', phone:'', email:'', emailLabel:'work',
      website:'', instagram:'https://www.instagram.com/raffzzz_mafu/', x:'',
      street:'', city:'', region:'', postal:'', country:'', note:'Fashion', favorite:false,
    },
    {
      id:'artist-sujeirapermanente', firstName:'Sujeirapermanente', organization:'', phoneLabel:'main', phone:'', email:'', emailLabel:'work',
      website:'', instagram:'https://www.instagram.com/sujeirapermanente?stkn=MTdraWh3aHhpN2FxeQ==', x:'',
      street:'', city:'', region:'', postal:'', country:'', note:'Music, Painter, Drawings', favorite:false,
    },
  ];
}

function createDefaultContactBook(){
  return {
    selectedId:'diev',
    contacts:[
      {
        id:'apple-inc', organization:'Apple Inc.', phoneLabel:'main', phone:'1-800-MY-APPLE',
        email:'', emailLabel:'work', website:'https://www.apple.com', instagram:'', x:'',
        street:'1 Infinite Loop', city:'Cupertino', region:'CA', postal:'95014', country:'United States', note:'', favorite:false,
      },
      {
        id:'bliss', organization:'BLISS', phoneLabel:'main', phone:'', email:'', emailLabel:'work',
        website:'', instagram:'https://www.instagram.com/blissworldweb/', x:'',
        street:'', city:'', region:'', postal:'', country:'', note:'', favorite:false,
      },
    ].concat(createArtistContactRecords()),
  };
}

function normalizeContactRecord(raw, index){
  if(!raw || typeof raw !== 'object') return null;
  const fields = ['firstName','lastName','organization','jobTitle','phoneLabel','phone','emailLabel','email','website','instagram','x','street','city','region','postal','country','note'];
  const contact = { id:String(raw.id || `contact-${index + 1}`), favorite:!!raw.favorite };
  fields.forEach(key => contact[key] = String(raw[key] == null ? '' : raw[key]).slice(0, 3000));
  return contact;
}

function loadContactBookData(){
  try{
    const raw = safeStorage.getItem(CONTACT_BOOK_STORAGE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && Array.isArray(parsed.contacts)){
        const version = Number(parsed.version) || 1;
        const book = {
          selectedId:String(parsed.selectedId || ''),
          contacts:parsed.contacts.map(normalizeContactRecord).filter(Boolean),
        };
        let changed = false;
        createArtistContactRecords().forEach(seed=>{
          const existing = book.contacts.find(contact => contact.id === seed.id);
          if(!existing){
            book.contacts.push(normalizeContactRecord(seed, book.contacts.length));
            changed = true;
          } else if(version < CONTACT_BOOK_DATA_VERSION){
            existing.note = seed.note;
            if(!existing.instagram) existing.instagram = seed.instagram;
            changed = true;
          }
        });
        if(version < CONTACT_BOOK_DATA_VERSION){
          book.contacts.forEach(contact=>{
            const isDiev = contact.id === 'diev';
            if(contact.favorite !== isDiev) changed = true;
            contact.favorite = isDiev;
          });
          book.selectedId = book.contacts.some(contact => contact.id === 'diev') ? 'diev' : (book.contacts[0]?.id || '');
          changed = true;
        }
        if(changed) saveContactBookData(book);
        return book;
      }
    }
  }catch(_){ }
  return createDefaultContactBook();
}

function saveContactBookData(book){
  try{
    safeStorage.setItem(CONTACT_BOOK_STORAGE_KEY, JSON.stringify({
      version:CONTACT_BOOK_DATA_VERSION,
      selectedId:book.selectedId || '',
      contacts:Array.isArray(book.contacts) ? book.contacts : [],
    }));
  }catch(_){ }
}

function getContactBookName(contact){
  if(!contact) return contactBookText('Novo Contato', 'New Contact');
  const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ').trim();
  return name || contact.organization || contactBookText('Novo Contato', 'New Contact');
}

function getContactBookSearchText(contact){
  return Object.values(contact || {}).filter(value => typeof value === 'string').join(' ').toLocaleLowerCase();
}

function getContactBookInitials(contact){
  const label = getContactBookName(contact);
  return label.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toLocaleUpperCase() || '?';
}

function getContactBookUrl(value){
  const input = String(value || '').trim();
  if(!input) return '';
  try{
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  }catch(_){ return ''; }
}

function sortContactBookContacts(contacts){
  return contacts.slice().sort((a, b)=>
    getContactBookName(a).localeCompare(getContactBookName(b), state.lang === 'pt' ? 'pt-BR' : 'en', { sensitivity:'base', numeric:true }) || a.id.localeCompare(b.id)
  );
}

function getContactBookSearchQuery(){
  return contactBookUi.search.trim().toLocaleLowerCase();
}

function getContactBookFilteredContacts(book, { includeSearch = true } = {}){
  const query = includeSearch ? getContactBookSearchQuery() : '';
  return sortContactBookContacts(Array.isArray(book?.contacts) ? book.contacts : []).filter(contact=>
    (contactBookUi.view !== 'favorites' || contact.favorite) &&
    (!query || getContactBookSearchText(contact).includes(query))
  );
}

function getContactBookCountLabel(count){
  return count === 1
    ? contactBookText('contato', 'contact')
    : contactBookText('contatos', 'contacts');
}

function renderContactBookRows(book){
  const filtered = getContactBookFilteredContacts(book, { includeSearch:false });
  if(!filtered.length){
    return `<div class="contact-book-empty-list">${contactBookUi.view === 'favorites' ? contactBookText('Nenhum favorito ainda.', 'No favorites yet.') : contactBookText('Nenhum contato.', 'No contacts yet.')}</div>`;
  }
  return filtered.map(contact=>{
    const selected = contact.id === contactBookUi.selectedId;
    const company = !!contact.organization && contact.organization !== getContactBookName(contact);
    return `
      <button class="contact-book-row${selected ? ' is-selected' : ''}" type="button" role="option" aria-selected="${selected ? 'true' : 'false'}" data-contact-id="${escapeHTML(contact.id)}">
        <span class="contact-book-row-avatar" aria-hidden="true">${escapeHTML(getContactBookInitials(contact))}</span>
        <span class="contact-book-row-copy"><strong>${escapeHTML(getContactBookName(contact))}</strong>${company ? `<small>${escapeHTML(contact.organization)}</small>` : ''}</span>
        ${contact.favorite ? '<span class="contact-book-row-star" aria-label="Favorite">★</span>' : ''}
      </button>
    `;
  }).join('');
}

function renderContactBookLinkRow(label, value, kind){
  if(!value) return '';
  let href = '';
  if(kind === 'email') href = `mailto:${encodeURIComponent(value)}`;
  else if(kind === 'phone') href = `tel:${value.replace(/[^0-9+]/g, '')}`;
  else href = getContactBookUrl(value);
  const rendered = href
    ? `<a href="${escapeHTML(href)}" ${kind === 'url' ? 'target="_blank" rel="noopener noreferrer"' : ''}>${escapeHTML(value)}</a>`
    : `<span>${escapeHTML(value)}</span>`;
  return `<div class="contact-book-field"><span class="contact-book-field-label">${escapeHTML(label)}</span><div class="contact-book-field-value">${rendered}</div></div>`;
}

function renderContactBookAddress(contact){
  const lines = [contact.street, [contact.city, contact.region, contact.postal].filter(Boolean).join(' '), contact.country].filter(Boolean);
  if(!lines.length) return '';
  return `<div class="contact-book-field contact-book-address"><span class="contact-book-field-label">${contactBookText('endereço', 'work')}</span><div class="contact-book-field-value">${lines.map(escapeHTML).join('<br>')}</div></div>`;
}

function renderContactBookDetail(contact){
  if(!contact){
    return `<div class="contact-book-empty-detail"><strong>${contactBookText('Seu livro de contatos', 'Your Contacts')}</strong><span>${contactBookText('Crie um contato para começar.', 'Create a contact to get started.')}</span></div>`;
  }
  const name = getContactBookName(contact);
  const subtitle = contact.organization && contact.organization !== name ? contact.organization : contact.jobTitle;
  return `
    <div class="contact-book-detail" data-contact-selected="${escapeHTML(contact.id)}">
      <header class="contact-book-detail-header">
        <div class="contact-book-avatar" aria-hidden="true">${escapeHTML(getContactBookInitials(contact))}</div>
        <div class="contact-book-detail-title"><h2>${escapeHTML(name)}</h2>${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ''}</div>
        <button class="contact-book-favorite${contact.favorite ? ' is-favorite' : ''}" type="button" data-contact-action="favorite" title="${contactBookText('Alternar favorito', 'Toggle favorite')}" aria-label="${contactBookText('Alternar favorito', 'Toggle favorite')}" aria-pressed="${contact.favorite ? 'true' : 'false'}">${contact.favorite ? '★' : '☆'}</button>
      </header>
      <div class="contact-book-fields">
        ${renderContactBookLinkRow(contact.phoneLabel || 'main', contact.phone, 'phone')}
        ${renderContactBookLinkRow(contact.emailLabel || 'email', contact.email, 'email')}
        ${renderContactBookLinkRow('homepage', contact.website, 'url')}
        ${renderContactBookLinkRow('Instagram', contact.instagram, 'url')}
        ${renderContactBookLinkRow('X', contact.x, 'url')}
        ${renderContactBookAddress(contact)}
        ${contact.note ? `<div class="contact-book-note"><span class="contact-book-field-label">${contactBookText('nota', 'note')}</span><p>${escapeHTML(contact.note).replace(/\n/g, '<br>')}</p></div>` : ''}
      </div>
      <footer class="contact-book-detail-actions">
        <button class="contact-book-button" type="button" data-contact-action="edit">${contactBookText('Editar', 'Edit')}</button>
        <button class="contact-book-button" type="button" data-contact-action="share">${contactBookText('Compartilhar', 'Share')}</button>
        <button class="contact-book-delete" type="button" data-contact-action="delete" title="${contactBookText('Apagar contato', 'Delete contact')}" aria-label="${contactBookText('Apagar contato', 'Delete contact')}">×</button>
      </footer>
    </div>
  `;
}

function contactBookInput(name, label, value, options = {}){
  const multiline = options.multiline === true;
  const type = options.type || 'text';
  const placeholder = options.placeholder || '';
  const input = multiline
    ? `<textarea name="${name}" rows="${options.rows || 2}" placeholder="${escapeHTML(placeholder)}">${escapeHTML(value || '')}</textarea>`
    : `<input name="${name}" type="${type}" value="${escapeHTML(value || '')}" placeholder="${escapeHTML(placeholder)}" autocomplete="${options.autocomplete || 'off'}" />`;
  return `<label class="contact-book-input contact-book-input-${name}"><span>${escapeHTML(label)}</span>${input}</label>`;
}

function renderContactBookEditor(contact, isNew){
  const value = contact || {};
  return `
    <form class="contact-book-edit-form" data-contact-form>
      <div class="contact-book-edit-heading">${contactBookText(isNew ? 'Novo Contato' : 'Editar Contato', isNew ? 'New Contact' : 'Edit Contact')}</div>
      <div class="contact-book-edit-grid">
        ${contactBookInput('firstName', contactBookText('nome', 'first'), value.firstName)}
        ${contactBookInput('lastName', contactBookText('sobrenome', 'last'), value.lastName)}
        ${contactBookInput('organization', contactBookText('empresa', 'company'), value.organization)}
        ${contactBookInput('jobTitle', contactBookText('cargo', 'title'), value.jobTitle)}
        ${contactBookInput('phoneLabel', contactBookText('rótulo do telefone', 'phone label'), value.phoneLabel || 'main')}
        ${contactBookInput('phone', contactBookText('telefone', 'phone'), value.phone, { type:'tel', autocomplete:'tel' })}
        ${contactBookInput('emailLabel', contactBookText('rótulo do e-mail', 'email label'), value.emailLabel || 'work')}
        ${contactBookInput('email', contactBookText('e-mail', 'email'), value.email, { type:'email', autocomplete:'email' })}
        ${contactBookInput('website', 'homepage', value.website, { autocomplete:'url', placeholder:'https://' })}
        ${contactBookInput('instagram', 'Instagram', value.instagram, { autocomplete:'url', placeholder:'https://' })}
        ${contactBookInput('x', 'X', value.x, { autocomplete:'url', placeholder:'https://' })}
        ${contactBookInput('street', contactBookText('rua', 'street'), value.street)}
        ${contactBookInput('city', contactBookText('cidade', 'city'), value.city)}
        ${contactBookInput('region', contactBookText('estado', 'state'), value.region)}
        ${contactBookInput('postal', contactBookText('CEP', 'postal code'), value.postal)}
        ${contactBookInput('country', contactBookText('país', 'country'), value.country)}
        ${contactBookInput('note', contactBookText('nota', 'note'), value.note, { multiline:true, rows:3 })}
      </div>
      <div class="contact-book-form-error" data-contact-form-error role="status" hidden></div>
      <footer class="contact-book-detail-actions contact-book-edit-actions">
        <button class="contact-book-button is-primary" type="submit">${contactBookText('Salvar', 'Save')}</button>
        <button class="contact-book-button" type="button" data-contact-action="cancel">${contactBookText('Cancelar', 'Cancel')}</button>
        ${!isNew ? `<button class="contact-book-delete" type="button" data-contact-action="delete" title="${contactBookText('Apagar contato', 'Delete contact')}" aria-label="${contactBookText('Apagar contato', 'Delete contact')}">×</button>` : ''}
      </footer>
    </form>
  `;
}

function renderContactBookCurrentDetail(filteredContacts){
  const selected = filteredContacts.find(contact => contact.id === contactBookUi.selectedId) || null;
  if(contactBookUi.editingId === 'new' && !contactBookUi.search.trim()){
    return renderContactBookEditor(contactBookUi.draft, true);
  }
  if(contactBookUi.editingId && contactBookUi.editingId !== 'new' && contactBookUi.editingId === selected?.id){
    const draft = contactBookUi.draft || selected;
    return renderContactBookEditor(draft, false);
  }
  return renderContactBookDetail(selected);
}

function renderContactBookContent(book = loadContactBookData()){
  const filteredContacts = getContactBookFilteredContacts(book);
  if(!filteredContacts.some(contact => contact.id === contactBookUi.selectedId)){
    contactBookUi.selectedId = filteredContacts[0]?.id || null;
  }
  const detail = renderContactBookCurrentDetail(filteredContacts);
  const count = filteredContacts.length;
  const title = contactBookUi.view === 'favorites' ? contactBookText('Favoritos', 'Favorites') : contactBookText('Todos os Contatos', 'All Contacts');
  return `
    <div class="contact-book" data-contact-book data-view="${contactBookUi.layout}" data-group="${contactBookUi.view}">
      <div class="contact-book-window-controls title-controls" aria-label="${contactBookText('Controles da janela', 'Window controls')}">
        <button class="wctl bevel" type="button" title="${contactBookText('Fechar', 'Close')}" aria-label="${contactBookText('Fechar', 'Close')}" data-action="close">×</button>
        <button class="wctl bevel" type="button" title="${contactBookText('Minimizar', 'Minimize')}" aria-label="${contactBookText('Minimizar', 'Minimize')}" data-action="min">_</button>
        <button class="wctl bevel" type="button" title="${contactBookText('Maximizar', 'Maximize')}" aria-label="${contactBookText('Maximizar', 'Maximize')}" data-action="max">&#x25A1;</button>
      </div>
      <div class="contact-book-window-drag-handle" data-drag="1" aria-hidden="true"></div>
      <section class="contact-book-left-page" aria-label="${contactBookText('Lista de contatos', 'Contacts list')}">
        <header class="contact-book-left-header">
          <h1 data-contact-list-title>${title}</h1>
          <div class="contact-book-search"><span aria-hidden="true">⌕</span><input type="search" name="contacts-search" data-contact-search value="${escapeHTML(contactBookUi.search)}" placeholder="${contactBookText('Buscar', 'Search')}" aria-label="${contactBookText('Buscar contatos', 'Search contacts')}" /></div>
        </header>
        <div class="contact-book-list" role="listbox" aria-label="${contactBookText('Contatos', 'Contacts')}">${renderContactBookRows(book)}<div class="contact-book-no-results" data-contact-no-results hidden>${contactBookText('Nenhum resultado.', 'No results found.')}</div></div>
        <footer class="contact-book-list-footer">
          <div class="contact-book-view-switch" role="group" aria-label="${contactBookText('Visualização', 'View')}" >
            <button type="button" data-contact-layout="list" class="${contactBookUi.layout === 'list' ? 'is-active' : ''}" aria-pressed="${contactBookUi.layout === 'list'}" title="${contactBookText('Lista', 'List view')}">☷</button>
            <button type="button" data-contact-layout="cards" class="${contactBookUi.layout === 'cards' ? 'is-active' : ''}" aria-pressed="${contactBookUi.layout === 'cards'}" title="${contactBookText('Cartões', 'Card view')}">▣</button>
          </div>
          <span class="contact-book-count" data-contact-count>${count} ${getContactBookCountLabel(count)}</span>
          <button class="contact-book-add" type="button" data-contact-action="new" title="${contactBookText('Novo contato', 'New contact')}" aria-label="${contactBookText('Novo contato', 'New contact')}">+</button>
        </footer>
      </section>
      <section class="contact-book-right-page" aria-label="${contactBookText('Ficha do contato', 'Contact card')}">
        <nav class="contact-book-groups" aria-label="${contactBookText('Grupos', 'Groups')}">
          <button type="button" data-contact-view="all" class="${contactBookUi.view === 'all' ? 'is-active' : ''}">${contactBookText('Todos', 'All')}</button>
          <button type="button" data-contact-view="favorites" class="${contactBookUi.view === 'favorites' ? 'is-active' : ''}">★ ${contactBookText('Favoritos', 'Favorites')}</button>
        </nav>
        <div class="contact-book-detail-wrap" data-contact-detail>${detail}</div>
      </section>
    </div>
  `;
}

function renderContactBookInto(winEl){
  const content = winEl && winEl.querySelector('.content');
  if(!content) return;
  const book = loadContactBookData();
  content.innerHTML = renderContactBookContent(book);
  updateContactBookFilter(content.querySelector('[data-contact-book]'), book);
}

function updateContactBookFilter(root, book = loadContactBookData()){
  if(!root) return;
  const query = getContactBookSearchQuery();
  const filteredContacts = getContactBookFilteredContacts(book);
  const visibleIds = new Set(filteredContacts.map(contact => contact.id));
  if(!visibleIds.has(contactBookUi.selectedId)) contactBookUi.selectedId = filteredContacts[0]?.id || null;
  if(contactBookUi.editingId && contactBookUi.editingId !== 'new' && contactBookUi.editingId !== contactBookUi.selectedId){
    contactBookUi.editingId = null;
    contactBookUi.draft = null;
  }
  root.querySelectorAll('.contact-book-row').forEach(row=>{
    const show = visibleIds.has(row.dataset.contactId);
    const selected = show && row.dataset.contactId === contactBookUi.selectedId;
    row.hidden = !show;
    row.classList.toggle('is-selected', selected);
    row.setAttribute('aria-selected', selected ? 'true' : 'false');
  });
  const emptyList = root.querySelector('.contact-book-empty-list');
  if(emptyList) emptyList.hidden = !!query;
  const noResults = root.querySelector('[data-contact-no-results]');
  if(noResults) noResults.hidden = filteredContacts.length !== 0 || !query;
  const count = root.querySelector('[data-contact-count]');
  if(count) count.textContent = `${filteredContacts.length} ${getContactBookCountLabel(filteredContacts.length)}`;

  const detail = root.querySelector('[data-contact-detail]');
  if(detail){
    const selected = filteredContacts.find(contact => contact.id === contactBookUi.selectedId) || null;
    const shouldShowEditor = (contactBookUi.editingId === 'new' && !query) ||
      (!!contactBookUi.editingId && contactBookUi.editingId !== 'new' && contactBookUi.editingId === selected?.id);
    const currentEditor = !!detail.querySelector('[data-contact-form]');
    const currentDetailId = detail.querySelector('[data-contact-selected]')?.dataset.contactSelected || null;
    const detailMatches = shouldShowEditor
      ? currentEditor
      : !currentEditor && currentDetailId === (selected?.id || null);
    if(!detailMatches) detail.innerHTML = renderContactBookCurrentDetail(filteredContacts);
  }
}

function resetContactBookToDIEV(winEl){
  const book = loadContactBookData();
  contactBookUi.selectedId = book.contacts.some(contact => contact.id === 'diev')
    ? 'diev'
    : (sortContactBookContacts(book.contacts)[0]?.id || null);
  contactBookUi.view = 'all';
  contactBookUi.search = '';
  contactBookUi.editingId = null;
  contactBookUi.draft = null;
  book.selectedId = contactBookUi.selectedId;
  saveContactBookData(book);
  if(winEl) renderContactBookInto(winEl);
}

function bindContactBookWindow(winEl){
  const content = winEl && winEl.querySelector('.content');
  if(!content || content.dataset.contactBookBound === '1') return;
  content.dataset.contactBookBound = '1';
  resetContactBookToDIEV(winEl);
  content.addEventListener('input', event=>{
    const search = event.target.closest('[data-contact-search]');
    if(search){
      contactBookUi.search = search.value;
      updateContactBookFilter(content, loadContactBookData());
    }
  });
  content.addEventListener('click', event=>{
    const row = event.target.closest('.contact-book-row[data-contact-id]');
    if(row){
      const book = loadContactBookData();
      contactBookUi.selectedId = row.dataset.contactId;
      contactBookUi.editingId = null;
      contactBookUi.draft = null;
      book.selectedId = contactBookUi.selectedId;
      saveContactBookData(book);
      renderContactBookInto(winEl);
      return;
    }
    const layout = event.target.closest('[data-contact-layout]');
    if(layout){
      contactBookUi.layout = layout.dataset.contactLayout === 'cards' ? 'cards' : 'list';
      renderContactBookInto(winEl);
      return;
    }
    const view = event.target.closest('[data-contact-view]');
    if(view){
      contactBookUi.view = view.dataset.contactView === 'favorites' ? 'favorites' : 'all';
      renderContactBookInto(winEl);
      return;
    }
    const actionButton = event.target.closest('[data-contact-action]');
    if(!actionButton) return;
    const action = actionButton.dataset.contactAction;
    const book = loadContactBookData();
    const selected = book.contacts.find(contact => contact.id === contactBookUi.selectedId) || null;
    if(action === 'new'){
      contactBookUi.view = 'all';
      contactBookUi.search = '';
      contactBookUi.editingId = 'new';
      contactBookUi.draft = normalizeContactRecord({ id:`contact-${Date.now().toString(36)}`, phoneLabel:'main', emailLabel:'work' }, 0);
      renderContactBookInto(winEl);
      requestAnimationFrame(()=>winEl.querySelector('[name="firstName"]')?.focus());
    } else if(action === 'edit' && selected){
      contactBookUi.editingId = selected.id;
      contactBookUi.draft = { ...selected };
      renderContactBookInto(winEl);
      requestAnimationFrame(()=>winEl.querySelector('[name="firstName"]')?.focus());
    } else if(action === 'cancel'){
      contactBookUi.editingId = null;
      contactBookUi.draft = null;
      renderContactBookInto(winEl);
    } else if(action === 'favorite' && selected){
      selected.favorite = !selected.favorite;
      book.selectedId = selected.id;
      saveContactBookData(book);
      renderContactBookInto(winEl);
    } else if(action === 'delete' && selected){
      const confirmed = window.confirm(contactBookText(`Apagar ${getContactBookName(selected)}?`, `Delete ${getContactBookName(selected)}?`));
      if(!confirmed) return;
      book.contacts = book.contacts.filter(contact => contact.id !== selected.id);
      contactBookUi.selectedId = sortContactBookContacts(book.contacts)[0]?.id || null;
      contactBookUi.search = '';
      contactBookUi.editingId = null;
      contactBookUi.draft = null;
      book.selectedId = contactBookUi.selectedId;
      saveContactBookData(book);
      renderContactBookInto(winEl);
    } else if(action === 'share' && selected){
      exportContactBookVCard(selected);
    }
  });
  content.addEventListener('submit', event=>{
    const form = event.target.closest('[data-contact-form]');
    if(!form) return;
    event.preventDefault();
    const formData = new FormData(form);
    const fields = {};
    formData.forEach((value, key)=> fields[key] = String(value).trim());
    const draft = contactBookUi.draft || {};
    const nameExists = fields.firstName || fields.lastName || fields.organization;
    const error = form.querySelector('[data-contact-form-error]');
    if(!nameExists){
      if(error){
        error.hidden = false;
        error.textContent = contactBookText('Informe um nome ou uma empresa para salvar.', 'Enter a name or company before saving.');
      }
      form.querySelector('[name="firstName"]')?.focus();
      return;
    }
    const contact = normalizeContactRecord({ ...draft, ...fields, id:draft.id || `contact-${Date.now().toString(36)}` }, 0);
    const book = loadContactBookData();
    const existingIndex = book.contacts.findIndex(item => item.id === contactBookUi.editingId);
    if(existingIndex >= 0) book.contacts[existingIndex] = contact;
    else book.contacts.push(contact);
    book.selectedId = contact.id;
    contactBookUi.selectedId = contact.id;
    contactBookUi.editingId = null;
    contactBookUi.draft = null;
    saveContactBookData(book);
    renderContactBookInto(winEl);
  });
}

function exportContactBookVCard(contact){
  const clean = value => String(value || '').replace(/[\r\n,;]/g, ' ').trim();
  const displayName = getContactBookName(contact);
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${clean(displayName)}`,
    `N:${clean(contact.lastName)};${clean(contact.firstName)};;;`,
  ];
  if(contact.organization) lines.push(`ORG:${clean(contact.organization)}`);
  if(contact.jobTitle) lines.push(`TITLE:${clean(contact.jobTitle)}`);
  if(contact.phone) lines.push(`TEL;TYPE=${clean(contact.phoneLabel || 'main')}:${clean(contact.phone)}`);
  if(contact.email) lines.push(`EMAIL;TYPE=${clean(contact.emailLabel || 'work')}:${clean(contact.email)}`);
  ['website','instagram','x'].forEach(key=>{
    const url = getContactBookUrl(contact[key]);
    if(url) lines.push(`URL:${url}`);
  });
  if(contact.street || contact.city || contact.country){
    lines.push(`ADR;TYPE=work:;;${clean(contact.street)};${clean(contact.city)};${clean(contact.region)};${clean(contact.postal)};${clean(contact.country)}`);
  }
  if(contact.note) lines.push(`NOTE:${clean(contact.note)}`);
  lines.push('END:VCARD');
  const blob = new Blob([lines.join('\r\n')], { type:'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${displayName.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'contact'}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

CONTENT.contact = renderContactBookContent;
