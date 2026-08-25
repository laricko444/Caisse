import { useState, useRef } from "react";

// ─── DONNÉES INITIALES ───────────────────────────────────────────────────────
const CATEGORIES = ["Tous", "Boissons", "Alimentation", "Snacks", "Hygiène", "Divers"];

const INITIAL_ARTICLES = [
  { id: 1,  nom: "Coca-Cola 33cl",        prix: 1.50, categorie: "Boissons",     stock: 48, tva: 20,  code: "BOI001" },
  { id: 2,  nom: "Eau Minérale 1,5L",     prix: 0.90, categorie: "Boissons",     stock: 60, tva: 5.5, code: "BOI002" },
  { id: 3,  nom: "Jus d'Orange 1L",       prix: 2.20, categorie: "Boissons",     stock: 24, tva: 5.5, code: "BOI003" },
  { id: 4,  nom: "Bière 33cl",            prix: 1.80, categorie: "Boissons",     stock: 36, tva: 20,  code: "BOI004" },
  { id: 5,  nom: "Pain Baguette",         prix: 1.10, categorie: "Alimentation", stock: 20, tva: 5.5, code: "ALI001" },
  { id: 6,  nom: "Yaourt Nature x4",      prix: 1.60, categorie: "Alimentation", stock: 18, tva: 5.5, code: "ALI002" },
  { id: 7,  nom: "Fromage Emmental",      prix: 3.50, categorie: "Alimentation", stock: 15, tva: 5.5, code: "ALI003" },
  { id: 8,  nom: "Chips Original 150g",   prix: 2.10, categorie: "Snacks",       stock: 30, tva: 20,  code: "SNA001" },
  { id: 9,  nom: "Barres Chocolatées x6", prix: 3.20, categorie: "Snacks",       stock: 22, tva: 20,  code: "SNA002" },
  { id: 10, nom: "Cacahuètes 250g",       prix: 1.90, categorie: "Snacks",       stock: 25, tva: 20,  code: "SNA003" },
  { id: 11, nom: "Savon Liquide 500ml",   prix: 2.80, categorie: "Hygiène",      stock: 14, tva: 20,  code: "HYG001" },
  { id: 12, nom: "Dentifrice 75ml",       prix: 1.95, categorie: "Hygiène",      stock: 18, tva: 20,  code: "HYG002" },
  { id: 13, nom: "Papier Toilette x6",    prix: 4.50, categorie: "Hygiène",      stock: 20, tva: 20,  code: "HYG003" },
  { id: 14, nom: "Stylo Bille",           prix: 0.80, categorie: "Divers",       stock: 50, tva: 20,  code: "DIV001" },
  { id: 15, nom: "Carnet A5",             prix: 2.50, categorie: "Divers",       stock: 30, tva: 20,  code: "DIV002" },
];

// ─── UTILITAIRES ─────────────────────────────────────────────────────────────
const fmt   = (n) => n.toFixed(2).replace(".", ",") + " €";
const genId = () => Date.now() + Math.floor(Math.random() * 1000);
const nowStr = () => new Date().toLocaleString("fr-FR");

// ─── COMPOSANT PRINCIPAL ─────────────────────────────────────────────────────
export default function Caisse() {
  const [articles, setArticles]           = useState(INITIAL_ARTICLES);
  const [panier, setPanier]               = useState([]);
  const [categorie, setCategorie]         = useState("Tous");
  const [recherche, setRecherche]         = useState("");
  const [onglet, setOnglet]               = useState("caisse");
  const [historique, setHistorique]       = useState([]);
  const [remise, setRemise]               = useState(0);
  const [modePaiement, setModePaiement]   = useState("especes");
  const [montantRecu, setMontantRecu]     = useState("");
  const [showTicket, setShowTicket]       = useState(false);
  const [derniereVente, setDerniereVente] = useState(null);
  const [showModalArticle, setShowModalArticle] = useState(false);
  const [articleEdit, setArticleEdit]     = useState(null);
  const [showConfirmVide, setShowConfirmVide]   = useState(false);
  const [notification, setNotification]   = useState(null);
  const [codeBarres, setCodeBarres]       = useState("");
  const codeRef = useRef(null);

  // Totaux
  const sousTotal      = panier.reduce((s, l) => s + l.prix * l.qte, 0);
  const montantRemise  = (sousTotal * remise) / 100;
  const totalNet       = sousTotal - montantRemise;
  const tvaTotal       = panier.reduce((s, l) => {
    const ht = (l.prix * l.qte) / (1 + l.tva / 100);
    return s + (l.prix * l.qte - ht);
  }, 0);
  const monnaie = parseFloat(montantRecu || 0) - totalNet;

  const articlesFiltres = articles.filter((a) => {
    const okCat    = categorie === "Tous" || a.categorie === categorie;
    const okSearch =
      a.nom.toLowerCase().includes(recherche.toLowerCase()) ||
      a.code.toLowerCase().includes(recherche.toLowerCase());
    return okCat && okSearch;
  });

  const notif = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 2500);
  };

  const ajouterAuPanier = (article) => {
    if (article.stock <= 0) { notif("Stock épuisé !", "error"); return; }
    setPanier((prev) => {
      const exist = prev.find((l) => l.id === article.id);
      if (exist) {
        if (exist.qte >= article.stock) { notif("Stock insuffisant !", "error"); return prev; }
        return prev.map((l) => l.id === article.id ? { ...l, qte: l.qte + 1 } : l);
      }
      return [...prev, { ...article, qte: 1 }];
    });
  };

  const modifierQte = (id, delta) => {
    setPanier((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const newQte = l.qte + delta;
        if (newQte <= 0) return null;
        const art = articles.find((a) => a.id === id);
        if (newQte > art.stock) { notif("Stock insuffisant !", "error"); return l; }
        return { ...l, qte: newQte };
      }).filter(Boolean)
    );
  };

  const supprimerLigne = (id) => setPanier((p) => p.filter((l) => l.id !== id));

  const validerVente = () => {
    if (panier.length === 0) return;
    if (modePaiement === "especes" && parseFloat(montantRecu || 0) < totalNet) {
      notif("Montant insuffisant !", "error"); return;
    }
    const vente = {
      id: genId(),
      date: nowStr(),
      lignes: [...panier],
      sousTotal,
      remise,
      montantRemise,
      totalNet,
      tvaTotal,
      modePaiement,
      montantRecu: parseFloat(montantRecu || totalNet),
      monnaie: modePaiement === "especes" ? Math.max(0, monnaie) : 0,
    };
    setArticles((prev) =>
      prev.map((a) => {
        const ligne = panier.find((l) => l.id === a.id);
        return ligne ? { ...a, stock: a.stock - ligne.qte } : a;
      })
    );
    setHistorique((h) => [vente, ...h]);
    setDerniereVente(vente);
    setPanier([]);
    setRemise(0);
    setMontantRecu("");
    setShowTicket(true);
    notif("Vente enregistrée ✓");
  };

  const handleCodeBarres = (e) => {
    if (e.key === "Enter") {
      const art = articles.find((a) => a.code === codeBarres.trim());
      if (art) { ajouterAuPanier(art); setCodeBarres(""); }
      else notif("Code article introuvable", "error");
    }
  };

  const sauvegarderArticle = (data) => {
    if (articleEdit?.id) {
      setArticles((p) => p.map((a) => a.id === articleEdit.id ? { ...a, ...data } : a));
      notif("Article modifié ✓");
    } else {
      setArticles((p) => [...p, { ...data, id: genId() }]);
      notif("Article créé ✓");
    }
    setShowModalArticle(false);
    setArticleEdit(null);
  };

  const supprimerArticle = (id) => {
    setArticles((p) => p.filter((a) => a.id !== id));
    notif("Article supprimé");
  };

  return (
    <div style={styles.app}>
      {/* NOTIFICATION */}
      {notification && (
        <div style={{ ...styles.notif, background: notification.type === "error" ? "#e53e3e" : "#38a169" }}>
          {notification.msg}
        </div>
      )}

      {/* HEADER */}
      <header style={styles.header}>
        <div style={styles.headerLogo}>
          <span style={styles.logoIcon}>🏪</span>
          <div>
            <div style={styles.logoTitle}>KASYS POS</div>
            <div style={styles.logoSub}>Logiciel de caisse</div>
          </div>
        </div>
        <nav style={styles.nav}>
          {[
            { key: "caisse",     label: "🛒 Caisse" },
            { key: "articles",   label: "📦 Articles" },
            { key: "historique", label: "📋 Historique" },
          ].map((o) => (
            <button
              key={o.key}
              style={{ ...styles.navBtn, ...(onglet === o.key ? styles.navBtnActive : {}) }}
              onClick={() => setOnglet(o.key)}
            >
              {o.label}
            </button>
          ))}
        </nav>
        <div style={styles.headerDate}>{nowStr()}</div>
      </header>

      {/* ═══════════════ ONGLET CAISSE ═══════════════ */}
      {onglet === "caisse" && (
        <div style={styles.caisseLayout}>
          {/* GAUCHE : catalogue articles */}
          <div style={styles.panneauArticles}>
            <div style={styles.searchBar}>
              <input
                placeholder="🔍 Rechercher un article..."
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                style={styles.input}
              />
              <input
                ref={codeRef}
                placeholder="📷 Code article + ↵"
                value={codeBarres}
                onChange={(e) => setCodeBarres(e.target.value)}
                onKeyDown={handleCodeBarres}
                style={{ ...styles.input, width: 160 }}
              />
            </div>
            <div style={styles.categories}>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategorie(c)}
                  style={{ ...styles.catBtn, ...(categorie === c ? styles.catBtnActive : {}) }}
                >
                  {c}
                </button>
              ))}
            </div>
            <div style={styles.grille}>
              {articlesFiltres.map((art) => (
                <button
                  key={art.id}
                  style={{ ...styles.artCard, ...(art.stock === 0 ? styles.artCardEpuise : {}) }}
                  onClick={() => ajouterAuPanier(art)}
                >
                  <div style={styles.artCode}>{art.code}</div>
                  <div style={styles.artNom}>{art.nom}</div>
                  <div style={styles.artPrix}>{fmt(art.prix)}</div>
                  <div style={styles.artStock}>
                    <span style={{ color: art.stock < 5 ? "#fc8181" : "#68d391" }}>
                      ● {art.stock} en stock
                    </span>
                  </div>
                </button>
              ))}
              {articlesFiltres.length === 0 && (
                <div style={styles.emptyMsg}>Aucun article trouvé</div>
              )}
            </div>
          </div>

          {/* DROITE : panier + paiement */}
          <div style={styles.panneauCaisse}>
            <div style={styles.panierHeader}>
              <span style={styles.panierTitre}>Ticket en cours</span>
              <button style={styles.btnDanger} onClick={() => panier.length && setShowConfirmVide(true)}>
                🗑 Vider
              </button>
            </div>

            <div style={styles.panierListe}>
              {panier.length === 0 && (
                <div style={styles.emptyPanier}>Aucun article<br />Cliquez sur un produit</div>
              )}
              {panier.map((ligne) => (
                <div key={ligne.id} style={styles.panierLigne}>
                  <div style={styles.ligneInfo}>
                    <div style={styles.ligneNom}>{ligne.nom}</div>
                    <div style={styles.lignePU}>{fmt(ligne.prix)} × {ligne.qte}</div>
                  </div>
                  <div style={styles.ligneControls}>
                    <button style={styles.btnQte} onClick={() => modifierQte(ligne.id, -1)}>−</button>
                    <span style={styles.ligneQte}>{ligne.qte}</span>
                    <button style={styles.btnQte} onClick={() => modifierQte(ligne.id, 1)}>+</button>
                    <span style={styles.ligneTotal}>{fmt(ligne.prix * ligne.qte)}</span>
                    <button style={styles.btnSuppr} onClick={() => supprimerLigne(ligne.id)}>✕</button>
                  </div>
                </div>
              ))}
            </div>

            {/* TOTAUX */}
            <div style={styles.totaux}>
              <div style={styles.totalLigne}>
                <span>Sous-total HT</span>
                <span>{fmt(sousTotal - tvaTotal)}</span>
              </div>
              <div style={styles.totalLigne}>
                <span>TVA</span>
                <span>{fmt(tvaTotal)}</span>
              </div>
              <div style={styles.totalLigne}>
                <span>Sous-total TTC</span>
                <span>{fmt(sousTotal)}</span>
              </div>
              <div style={styles.totalLigne}>
                <span>
                  Remise
                  <input
                    type="number" min="0" max="100" value={remise}
                    onChange={(e) => setRemise(Math.min(100, Math.max(0, Number(e.target.value))))}
                    style={styles.inputRemise}
                  />%
                </span>
                <span style={{ color: "#fc8181" }}>−{fmt(montantRemise)}</span>
              </div>
              <div style={styles.totalFinal}>
                <span>TOTAL TTC</span>
                <span>{fmt(totalNet)}</span>
              </div>
            </div>

            {/* PAIEMENT */}
            <div style={styles.paiementBlock}>
              <div style={styles.paiementLabel}>Mode de paiement</div>
              <div style={styles.paiementBtns}>
                {["especes", "carte", "cheque"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setModePaiement(m)}
                    style={{ ...styles.modeBtn, ...(modePaiement === m ? styles.modeBtnActive : {}) }}
                  >
                    {m === "especes" ? "💵 Espèces" : m === "carte" ? "💳 Carte" : "📝 Chèque"}
                  </button>
                ))}
              </div>
              {modePaiement === "especes" && (
                <div style={styles.especesBlock}>
                  <input
                    type="number" placeholder="Montant reçu (€)"
                    value={montantRecu}
                    onChange={(e) => setMontantRecu(e.target.value)}
                    style={{ ...styles.input, textAlign: "right", fontSize: 18 }}
                  />
                  {parseFloat(montantRecu || 0) >= totalNet && totalNet > 0 && (
                    <div style={styles.monnaie}>
                      Monnaie à rendre : <strong>{fmt(Math.max(0, monnaie))}</strong>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              style={{ ...styles.btnValider, ...(panier.length === 0 ? styles.btnValiderDisabled : {}) }}
              onClick={validerVente}
              disabled={panier.length === 0}
            >
              ✓ VALIDER LA VENTE — {fmt(totalNet)}
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════ ONGLET ARTICLES ═══════════════ */}
      {onglet === "articles" && (
        <div style={styles.page}>
          <div style={styles.pageHeader}>
            <h2 style={styles.pageTitle}>📦 Gestion des articles</h2>
            <button style={styles.btnPrimary} onClick={() => { setArticleEdit(null); setShowModalArticle(true); }}>
              + Nouvel article
            </button>
          </div>
          <input
            placeholder="🔍 Rechercher..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            style={{ ...styles.input, maxWidth: 320, marginBottom: 16 }}
          />
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.thead}>
                  {["Code", "Désignation", "Catégorie", "Prix TTC", "TVA", "Stock", "Actions"].map((h) => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {articles
                  .filter((a) =>
                    a.nom.toLowerCase().includes(recherche.toLowerCase()) ||
                    a.code.toLowerCase().includes(recherche.toLowerCase())
                  )
                  .map((a) => (
                    <tr key={a.id} style={styles.tr}>
                      <td style={styles.td}><code style={styles.code}>{a.code}</code></td>
                      <td style={styles.td}>{a.nom}</td>
                      <td style={styles.td}><span style={styles.badge}>{a.categorie}</span></td>
                      <td style={{ ...styles.td, fontWeight: 700 }}>{fmt(a.prix)}</td>
                      <td style={styles.td}>{a.tva}%</td>
                      <td style={styles.td}>
                        <span style={{ color: a.stock < 5 ? "#fc8181" : "#68d391", fontWeight: 600 }}>
                          {a.stock}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <button style={styles.btnEdit} onClick={() => { setArticleEdit(a); setShowModalArticle(true); }}>✏️</button>
                        <button style={styles.btnDel}  onClick={() => supprimerArticle(a.id)}>🗑</button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════ ONGLET HISTORIQUE ═══════════════ */}
      {onglet === "historique" && (
        <div style={styles.page}>
          <h2 style={styles.pageTitle}>📋 Historique des ventes</h2>
          {historique.length === 0 && <div style={styles.emptyMsg}>Aucune vente enregistrée</div>}
          <div style={styles.histoListe}>
            {historique.map((v) => (
              <div key={v.id} style={styles.histoCard}>
                <div style={styles.histoCardHeader}>
                  <div>
                    <div style={styles.histoDate}>#{String(v.id).slice(-6)} — {v.date}</div>
                    <div style={styles.histoMode}>
                      {v.modePaiement === "especes" ? "💵 Espèces" : v.modePaiement === "carte" ? "💳 Carte" : "📝 Chèque"}
                      {v.remise > 0 && <span style={styles.badgeRemise}>−{v.remise}%</span>}
                    </div>
                  </div>
                  <div style={styles.histoTotal}>{fmt(v.totalNet)}</div>
                </div>
                <div style={styles.histoLignes}>
                  {v.lignes.map((l) => (
                    <div key={l.id} style={styles.histoLigne}>
                      <span>{l.nom} × {l.qte}</span>
                      <span>{fmt(l.prix * l.qte)}</span>
                    </div>
                  ))}
                </div>
                <div style={styles.histoFooter}>
                  <span>TVA : {fmt(v.tvaTotal)}</span>
                  {v.modePaiement === "especes" && <span>Monnaie rendue : {fmt(v.monnaie)}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL TICKET ═══════════════ */}
      {showTicket && derniereVente && (
        <div style={styles.overlay} onClick={() => setShowTicket(false)}>
          <div style={styles.ticket} onClick={(e) => e.stopPropagation()}>
            <div style={styles.ticketHeader}>
              <div style={styles.ticketLogo}>🏪 KASYS POS</div>
              <div style={styles.ticketDate}>{derniereVente.date}</div>
              <div style={styles.ticketNum}>N° {String(derniereVente.id).slice(-6)}</div>
            </div>
            <div style={styles.ticketDivider} />
            {derniereVente.lignes.map((l) => (
              <div key={l.id} style={styles.ticketLigne}>
                <span>{l.nom}</span>
                <span>{l.qte} × {fmt(l.prix)}</span>
                <span>{fmt(l.prix * l.qte)}</span>
              </div>
            ))}
            <div style={styles.ticketDivider} />
            <div style={styles.ticketRow}><span>Sous-total TTC</span><span>{fmt(derniereVente.sousTotal)}</span></div>
            {derniereVente.remise > 0 && (
              <div style={styles.ticketRow}>
                <span>Remise {derniereVente.remise}%</span>
                <span>−{fmt(derniereVente.montantRemise)}</span>
              </div>
            )}
            <div style={{ ...styles.ticketRow, fontWeight: 800, fontSize: 18 }}>
              <span>TOTAL TTC</span><span>{fmt(derniereVente.totalNet)}</span>
            </div>
            <div style={styles.ticketRow}><span>TVA incluse</span><span>{fmt(derniereVente.tvaTotal)}</span></div>
            <div style={styles.ticketDivider} />
            <div style={styles.ticketRow}>
              <span>
                {derniereVente.modePaiement === "especes" ? "💵 Espèces reçus"
                  : derniereVente.modePaiement === "carte" ? "💳 Carte" : "📝 Chèque"}
              </span>
              <span>{fmt(derniereVente.montantRecu)}</span>
            </div>
            {derniereVente.modePaiement === "especes" && (
              <div style={styles.ticketRow}><span>Monnaie rendue</span><span>{fmt(derniereVente.monnaie)}</span></div>
            )}
            <div style={styles.ticketDivider} />
            <div style={styles.ticketMerci}>Merci de votre achat ! 🙏</div>
            <button style={styles.btnValider} onClick={() => setShowTicket(false)}>Fermer le ticket</button>
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL ARTICLE ═══════════════ */}
      {showModalArticle && (
        <ModalArticle
          article={articleEdit}
          onSave={sauvegarderArticle}
          onClose={() => { setShowModalArticle(false); setArticleEdit(null); }}
        />
      )}

      {/* ═══════════════ CONFIRM VIDER ═══════════════ */}
      {showConfirmVide && (
        <div style={styles.overlay}>
          <div style={styles.confirmBox}>
            <div style={{ fontSize: 36 }}>🗑</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Vider le panier ?</div>
            <div style={{ color: "#a0aec0", marginBottom: 20 }}>Tous les articles seront retirés.</div>
            <div style={{ display: "flex", gap: 12 }}>
              <button style={styles.btnDanger}     onClick={() => { setPanier([]); setShowConfirmVide(false); }}>Oui, vider</button>
              <button style={styles.btnSecondary}  onClick={() => setShowConfirmVide(false)}>Annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MODAL ARTICLE ────────────────────────────────────────────────────────────
function ModalArticle({ article, onSave, onClose }) {
  const [form, setForm] = useState({
    code:      article?.code      || "",
    nom:       article?.nom       || "",
    prix:      article?.prix      || "",
    categorie: article?.categorie || "Divers",
    tva:       article?.tva       || 20,
    stock:     article?.stock     || 0,
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.code || !form.nom || !form.prix) return;
    onSave({ ...form, prix: parseFloat(form.prix), tva: parseFloat(form.tva), stock: parseInt(form.stock) });
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.modalHeader}>
          <span style={{ fontWeight: 700, fontSize: 18 }}>
            {article ? "✏️ Modifier l'article" : "➕ Nouvel article"}
          </span>
          <button style={styles.btnClose} onClick={onClose}>✕</button>
        </div>
        <div style={styles.modalBody}>
          {[
            { label: "Code article",  key: "code",  type: "text"   },
            { label: "Désignation",   key: "nom",   type: "text"   },
            { label: "Prix TTC (€)",  key: "prix",  type: "number" },
            { label: "Stock",         key: "stock", type: "number" },
          ].map(({ label, key, type }) => (
            <label key={key} style={styles.label}>
              {label}
              <input
                type={type}
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
                style={styles.input}
              />
            </label>
          ))}
          <label style={styles.label}>
            Catégorie
            <select value={form.categorie} onChange={(e) => set("categorie", e.target.value)} style={styles.input}>
              {CATEGORIES.filter((c) => c !== "Tous").map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label style={styles.label}>
            TVA (%)
            <select value={form.tva} onChange={(e) => set("tva", e.target.value)} style={styles.input}>
              {[0, 2.1, 5.5, 10, 20].map((t) => <option key={t} value={t}>{t}%</option>)}
            </select>
          </label>
        </div>
        <div style={styles.modalFooter}>
          <button style={styles.btnSecondary} onClick={onClose}>Annuler</button>
          <button style={styles.btnPrimary}   onClick={handleSave}>💾 Enregistrer</button>
        </div>
      </div>
    </div>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = {
  app: {
    fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    background: "#0f1117",
    color: "#e2e8f0",
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    background: "linear-gradient(135deg, #1a1d2e 0%, #16213e 100%)",
    borderBottom: "1px solid #2d3748",
    padding: "0 24px",
    height: 64,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    boxShadow: "0 2px 12px rgba(0,0,0,0.4)",
  },
  headerLogo:  { display: "flex", alignItems: "center", gap: 12 },
  logoIcon:    { fontSize: 28 },
  logoTitle:   { fontWeight: 800, fontSize: 20, color: "#63b3ed", letterSpacing: 1 },
  logoSub:     { fontSize: 11, color: "#718096", letterSpacing: 2, textTransform: "uppercase" },
  nav:         { display: "flex", gap: 8 },
  navBtn: {
    padding: "8px 20px", borderRadius: 8, border: "1px solid #2d3748",
    background: "transparent", color: "#a0aec0", cursor: "pointer",
    fontWeight: 600, fontSize: 14, transition: "all .2s",
  },
  navBtnActive:  { background: "#2b6cb0", color: "#fff", border: "1px solid #3182ce" },
  headerDate:    { fontSize: 12, color: "#718096" },
  notif: {
    position: "fixed", top: 80, right: 24, padding: "12px 24px",
    borderRadius: 10, color: "#fff", fontWeight: 700, zIndex: 9999,
    boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
  },
  // CAISSE
  caisseLayout: { display: "flex", flex: 1, overflow: "hidden", height: "calc(100vh - 64px)" },
  panneauArticles: {
    flex: 1, display: "flex", flexDirection: "column",
    padding: 16, gap: 12, overflow: "hidden",
    borderRight: "1px solid #2d3748",
  },
  panneauCaisse: {
    width: 380, display: "flex", flexDirection: "column",
    background: "#1a1d2e", padding: 16, gap: 0, overflow: "auto",
  },
  searchBar:  { display: "flex", gap: 10 },
  input: {
    flex: 1, padding: "10px 14px", borderRadius: 8,
    background: "#1a1d2e", border: "1px solid #2d3748",
    color: "#e2e8f0", fontSize: 14, outline: "none",
    width: "100%", boxSizing: "border-box",
  },
  categories:   { display: "flex", gap: 8, flexWrap: "wrap" },
  catBtn: {
    padding: "6px 14px", borderRadius: 20, border: "1px solid #2d3748",
    background: "transparent", color: "#a0aec0", cursor: "pointer",
    fontSize: 13, fontWeight: 500, transition: "all .2s",
  },
  catBtnActive: { background: "#2b6cb0", color: "#fff", border: "1px solid #3182ce" },
  grille: {
    flex: 1, display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
    gap: 10, overflowY: "auto", padding: 4,
  },
  artCard: {
    background: "linear-gradient(135deg, #1e2438 0%, #1a1d2e 100%)",
    border: "1px solid #2d3748", borderRadius: 12,
    padding: 14, cursor: "pointer", textAlign: "left",
    transition: "all .2s", color: "#e2e8f0",
    display: "flex", flexDirection: "column", gap: 4,
  },
  artCardEpuise: { opacity: 0.5, cursor: "not-allowed" },
  artCode:  { fontSize: 10, color: "#718096", letterSpacing: 1, fontFamily: "monospace" },
  artNom:   { fontWeight: 600, fontSize: 14, lineHeight: 1.3 },
  artPrix:  { fontWeight: 800, fontSize: 18, color: "#63b3ed", marginTop: 4 },
  artStock: { fontSize: 11, marginTop: 4 },
  emptyMsg: { color: "#718096", padding: 24, gridColumn: "1/-1", textAlign: "center" },
  // PANIER
  panierHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    paddingBottom: 12, borderBottom: "1px solid #2d3748", marginBottom: 8,
  },
  panierTitre:  { fontWeight: 800, fontSize: 16, color: "#63b3ed" },
  panierListe: {
    flex: 1, overflowY: "auto", display: "flex", flexDirection: "column",
    gap: 4, minHeight: 120, maxHeight: 260,
  },
  emptyPanier:  { textAlign: "center", color: "#718096", padding: "32px 0", fontSize: 14 },
  panierLigne: {
    background: "#0f1117", borderRadius: 8, padding: "10px 12px",
    border: "1px solid #2d3748",
  },
  ligneInfo:    { display: "flex", justifyContent: "space-between", marginBottom: 6 },
  ligneNom:     { fontWeight: 600, fontSize: 13 },
  lignePU:      { fontSize: 12, color: "#718096" },
  ligneControls:{ display: "flex", alignItems: "center", gap: 6 },
  btnQte: {
    width: 26, height: 26, borderRadius: 6, border: "1px solid #2d3748",
    background: "#1a1d2e", color: "#e2e8f0", cursor: "pointer",
    fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center",
  },
  ligneQte:     { minWidth: 24, textAlign: "center", fontWeight: 700 },
  ligneTotal:   { marginLeft: "auto", fontWeight: 700, color: "#63b3ed" },
  btnSuppr:     { background: "transparent", border: "none", color: "#fc8181", cursor: "pointer", fontSize: 14, padding: "2px 6px" },
  // TOTAUX
  totaux: {
    background: "#0f1117", borderRadius: 10, padding: "12px 14px",
    margin: "12px 0", display: "flex", flexDirection: "column", gap: 6,
    border: "1px solid #2d3748",
  },
  totalLigne:   { display: "flex", justifyContent: "space-between", fontSize: 13, color: "#a0aec0" },
  totalFinal: {
    display: "flex", justifyContent: "space-between",
    fontWeight: 800, fontSize: 20, color: "#63b3ed",
    borderTop: "1px solid #2d3748", paddingTop: 8, marginTop: 4,
  },
  inputRemise: {
    width: 44, padding: "2px 6px", borderRadius: 6,
    background: "#1a1d2e", border: "1px solid #2d3748",
    color: "#e2e8f0", fontSize: 13, margin: "0 4px", textAlign: "center",
  },
  // PAIEMENT
  paiementBlock:  { display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 },
  paiementLabel:  { fontWeight: 600, fontSize: 13, color: "#a0aec0" },
  paiementBtns:   { display: "flex", gap: 8 },
  modeBtn: {
    flex: 1, padding: "10px 6px", borderRadius: 8, border: "1px solid #2d3748",
    background: "transparent", color: "#a0aec0", cursor: "pointer",
    fontWeight: 600, fontSize: 13, transition: "all .2s",
  },
  modeBtnActive:  { background: "#276749", color: "#9ae6b4", border: "1px solid #276749" },
  especesBlock:   { display: "flex", flexDirection: "column", gap: 6 },
  monnaie: {
    background: "#1c4532", borderRadius: 8, padding: "8px 12px",
    color: "#9ae6b4", fontSize: 14, fontWeight: 600,
    border: "1px solid #276749",
  },
  btnValider: {
    background: "linear-gradient(135deg, #2f855a, #276749)",
    color: "#fff", border: "none", borderRadius: 10,
    padding: "16px", fontWeight: 800, fontSize: 15,
    cursor: "pointer", width: "100%", letterSpacing: 0.5,
  },
  btnValiderDisabled: { opacity: 0.4, cursor: "not-allowed" },
  // ARTICLES PAGE
  page:       { padding: 24, flex: 1, overflowY: "auto" },
  pageHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  pageTitle:  { fontWeight: 800, fontSize: 22, margin: 0 },
  tableWrap:  { overflowX: "auto", borderRadius: 12, border: "1px solid #2d3748" },
  table:      { width: "100%", borderCollapse: "collapse" },
  thead:      { background: "#1a1d2e" },
  th: { padding: "12px 16px", textAlign: "left", fontWeight: 700, fontSize: 13, color: "#a0aec0", borderBottom: "1px solid #2d3748" },
  tr: { borderBottom: "1px solid #1a1d2e", transition: "background .15s" },
  td: { padding: "12px 16px", fontSize: 14 },
  code: { background: "#1a1d2e", padding: "2px 8px", borderRadius: 6, fontSize: 12, color: "#63b3ed", fontFamily: "monospace" },
  badge:       { background: "#2b6cb0", color: "#bee3f8", padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600 },
  badgeRemise: { background: "#744210", color: "#fbd38d", padding: "2px 8px",  borderRadius: 20, fontSize: 12, marginLeft: 8 },
  btnEdit: { background: "transparent", border: "none", cursor: "pointer", fontSize: 18, marginRight: 4 },
  btnDel:  { background: "transparent", border: "none", cursor: "pointer", fontSize: 18 },
  // HISTORIQUE
  histoListe:  { display: "flex", flexDirection: "column", gap: 12 },
  histoCard:   { background: "#1a1d2e", borderRadius: 12, border: "1px solid #2d3748", overflow: "hidden" },
  histoCardHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
    padding: "14px 16px", borderBottom: "1px solid #2d3748",
  },
  histoDate:   { fontWeight: 700, fontSize: 14 },
  histoMode:   { fontSize: 13, color: "#718096", marginTop: 2 },
  histoTotal:  { fontWeight: 800, fontSize: 22, color: "#63b3ed" },
  histoLignes: { padding: "10px 16px", display: "flex", flexDirection: "column", gap: 4 },
  histoLigne:  { display: "flex", justifyContent: "space-between", fontSize: 13, color: "#a0aec0" },
  histoFooter: {
    display: "flex", justifyContent: "space-between",
    padding: "10px 16px", background: "#0f1117",
    fontSize: 12, color: "#718096",
  },
  // TICKET
  overlay: {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
  },
  ticket: {
    background: "#fff", color: "#1a1a1a", padding: 24,
    borderRadius: 12, width: 320, maxHeight: "90vh", overflowY: "auto",
    fontFamily: "monospace", boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
  },
  ticketHeader:  { textAlign: "center", marginBottom: 12 },
  ticketLogo:    { fontWeight: 800, fontSize: 18, marginBottom: 4 },
  ticketDate:    { fontSize: 12, color: "#666" },
  ticketNum:     { fontSize: 12, color: "#666" },
  ticketDivider: { borderTop: "1px dashed #ccc", margin: "10px 0" },
  ticketLigne:   { display: "flex", justifyContent: "space-between", fontSize: 13, gap: 4, marginBottom: 4, flexWrap: "wrap" },
  ticketRow:     { display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 4 },
  ticketMerci:   { textAlign: "center", fontSize: 14, fontWeight: 700, margin: "12px 0", color: "#2f855a" },
  // MODAL
  modal: {
    background: "#1a1d2e", borderRadius: 16, width: 440,
    border: "1px solid #2d3748", boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
    maxHeight: "90vh", overflowY: "auto",
  },
  modalHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "16px 20px", borderBottom: "1px solid #2d3748",
  },
  modalBody:   { padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 },
  modalFooter: { padding: "12px 20px", borderTop: "1px solid #2d3748", display: "flex", gap: 10, justifyContent: "flex-end" },
  label:       { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "#a0aec0", fontWeight: 600 },
  confirmBox: {
    background: "#1a1d2e", borderRadius: 16, padding: 32,
    textAlign: "center", border: "1px solid #2d3748",
    boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
  },
  // BOUTONS
  btnPrimary: {
    padding: "10px 20px", borderRadius: 8, border: "none",
    background: "#2b6cb0", color: "#fff", cursor: "pointer",
    fontWeight: 700, fontSize: 14,
  },
  btnSecondary: {
    padding: "10px 20px", borderRadius: 8,
    border: "1px solid #2d3748", background: "transparent",
    color: "#a0aec0", cursor: "pointer", fontWeight: 600, fontSize: 14,
  },
  btnDanger: {
    padding: "8px 14px", borderRadius: 8, border: "none",
    background: "#742a2a", color: "#fc8181", cursor: "pointer",
    fontWeight: 700, fontSize: 13,
  },
  btnClose: { background: "transparent", border: "none", color: "#718096", cursor: "pointer", fontSize: 20 },
};
