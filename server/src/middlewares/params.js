// Every ":id" in an address must be a whole number: "/animals/abc" answers 404, not a server error
export function requireNumericParams(router, names = ['id', 'photoId']) {
  for (const name of names) {
    router.param(name, (req, res, next, value) => {
      if (/^\d{1,10}$/.test(value)) return next();
      res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
    });
  }
}
