// The database stores English codes; the screen shows Turkish words.
export const SEX_LABELS = { male: 'Erkek', female: 'Dişi', unknown: 'Bilinmiyor' };

export const STATUS_LABELS = {
  in_shelter: 'Barınakta',
  adoptable: 'Sahiplendirilebilir',
  reserved: 'Rezerve',
  adopted: 'Sahiplendirildi',
  deceased: 'Öldü',
  transferred: 'Nakledildi',
};

// Turkish label -> code (used when sending a form)
export const SEX_CODES = Object.fromEntries(Object.entries(SEX_LABELS).map(([code, label]) => [label, code]));

// Animals that are physically in the shelter right now
export const PRESENT_STATUSES = ['in_shelter', 'adoptable', 'reserved'];
