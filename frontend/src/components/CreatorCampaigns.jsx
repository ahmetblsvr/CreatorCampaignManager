import { useState } from "react";
import { useBusiness } from "../context/useBusiness";
import { formatCompactNumber } from "../utils/format";
import StatCard from "./StatCard";
import "./CreatorCampaigns.css";

const PLATFORMS = ["YouTube", "Instagram", "TikTok", "Twitch", "X"];

function CreatorCampaigns() {
  const {
    creators,
    campaigns,
    customers,
    isAdmin,
    formatCurrency,
    addCreator,
    updateCreator,
    deleteCreator,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    addTransaction
  } = useBusiness();

  const [tab, setTab] = useState("campaigns");
  const [banner, setBanner] = useState("");

  // Creator form
  const [crName, setCrName] = useState("");
  const [crHandle, setCrHandle] = useState("");
  const [crPlatform, setCrPlatform] = useState("Instagram");
  const [crCategory, setCrCategory] = useState("Teknoloji");
  const [crFollowers, setCrFollowers] = useState("");
  const [crEngagement, setCrEngagement] = useState("");
  const [crRate, setCrRate] = useState("");
  const [crEmail, setCrEmail] = useState("");
  const [crEditingId, setCrEditingId] = useState(null);
  const [crSearch, setCrSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("Tümü");

  // Campaign form
  const [cpName, setCpName] = useState("");
  const [cpBrandId, setCpBrandId] = useState("");
  const [cpCreatorId, setCpCreatorId] = useState("");
  const [cpBudget, setCpBudget] = useState("");
  const [cpCommission, setCpCommission] = useState("20");
  const [cpStatus, setCpStatus] = useState("Planlama");
  const [cpDeliverable, setCpDeliverable] = useState("");
  const [cpDate, setCpDate] = useState("");
  const [cpViews, setCpViews] = useState("0");
  const [cpClicks, setCpClicks] = useState("0");
  const [cpConversions, setCpConversions] = useState("0");
  const [cpEditingId, setCpEditingId] = useState(null);
  const [cpStatusFilter, setCpStatusFilter] = useState("Tümü");

  async function handleCreatorSubmit(e) {
    e.preventDefault();
    if (!crName.trim() || !crHandle.trim()) return;
    const payload = {
      name: crName,
      handle: crHandle,
      platform: crPlatform,
      category: crCategory,
      followers: Number(crFollowers || 0),
      engagementRate: Number(crEngagement || 0),
      ratePerPost: Number(crRate || 0),
      email: crEmail,
      status: "Aktif"
    };
    if (crEditingId !== null) {
      await updateCreator(crEditingId, payload);
      setCrEditingId(null);
    } else {
      await addCreator(payload);
    }
    setCrName("");
    setCrHandle("");
    setCrFollowers("");
    setCrEngagement("");
    setCrRate("");
    setCrEmail("");
  }

  function editCreator(cr) {
    setCrName(cr.name);
    setCrHandle(cr.handle);
    setCrPlatform(cr.platform);
    setCrCategory(cr.category);
    setCrFollowers(String(cr.followers));
    setCrEngagement(String(cr.engagementRate));
    setCrRate(String(cr.ratePerPost));
    setCrEmail(cr.email || "");
    setCrEditingId(cr.id);
  }

  async function handleCampaignSubmit(e) {
    e.preventDefault();
    const brand = customers.find(c => String(c.id) === String(cpBrandId));
    const creator = creators.find(c => String(c.id) === String(cpCreatorId));
    if (!cpName.trim() || !brand || !creator || Number(cpBudget) <= 0) return;

    const payload = {
      name: cpName,
      brandCustomerId: brand.id,
      brandName: brand.company,
      creatorId: creator.id,
      creatorName: `${creator.name} (${creator.handle})`,
      budget: Number(cpBudget),
      commissionRate: Number(cpCommission || 0),
      status: cpStatus,
      deliverable: cpDeliverable,
      deliverableDate: cpDate,
      views: Number(cpViews || 0),
      clicks: Number(cpClicks || 0),
      conversions: Number(cpConversions || 0)
    };
    if (cpEditingId !== null) {
      await updateCampaign(cpEditingId, payload);
      setCpEditingId(null);
    } else {
      await addCampaign(payload);
    }
    resetCampaignForm();
  }

  function resetCampaignForm() {
    setCpName("");
    setCpBrandId("");
    setCpCreatorId("");
    setCpBudget("");
    setCpCommission("20");
    setCpStatus("Planlama");
    setCpDeliverable("");
    setCpDate("");
    setCpViews("0");
    setCpClicks("0");
    setCpConversions("0");
    setCpEditingId(null);
  }

  function editCampaign(cp) {
    setCpName(cp.name);
    setCpBrandId(cp.brandCustomerId ? String(cp.brandCustomerId) : "");
    setCpCreatorId(cp.creatorId ? String(cp.creatorId) : "");
    setCpBudget(String(cp.budget));
    setCpCommission(String(cp.commissionRate));
    setCpStatus(cp.status);
    setCpDeliverable(cp.deliverable || "");
    setCpDate(cp.deliverableDate || "");
    setCpViews(String(cp.views || 0));
    setCpClicks(String(cp.clicks || 0));
    setCpConversions(String(cp.conversions || 0));
    setCpEditingId(cp.id);
  }

  async function bookCommissionIncome(cp) {
    const commission = Math.round(
      (Number(cp.budget || 0) * Number(cp.commissionRate || 0)) / 100
    );
    if (commission <= 0) return;
    await addTransaction({
      title: `Ajans Komisyonu: ${cp.name} (%${cp.commissionRate})`,
      type: "income",
      category: "Ajans Komisyonu",
      amount: commission,
      date: new Date().toISOString().slice(0, 10),
      projectId: null
    });
    setBanner(
      `${cp.name} kampanyasının ${formatCurrency(commission)} tutarındaki komisyonu Gelir olarak işlendi.`
    );
    setTimeout(() => setBanner(""), 4000);
  }

  const totalCampaignBudget = campaigns.reduce(
    (sum, c) => sum + Number(c.budget || 0),
    0
  );
  const totalCommission = campaigns.reduce(
    (sum, c) =>
      sum + Math.round((Number(c.budget || 0) * Number(c.commissionRate || 0)) / 100),
    0
  );
  const totalViews = campaigns.reduce((sum, c) => sum + Number(c.views || 0), 0);

  const filteredCreators = creators.filter(c => {
    const q = crSearch.toLowerCase();
    const matchesQ =
      c.name.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);
    const matchesP = platformFilter === "Tümü" || c.platform === platformFilter;
    return matchesQ && matchesP;
  });

  const filteredCampaigns = campaigns.filter(
    c => cpStatusFilter === "Tümü" || c.status === cpStatusFilter
  );

  return (
    <div className="campaigns-page">
      <div className="stats-grid">
        <StatCard
          title="Creator Havuzu"
          value={creators.length}
          description="Kayıtlı içerik üreticisi"
          accent="info"
        />
        <StatCard
          title="Toplam Kampanya Bütçesi"
          value={formatCurrency(totalCampaignBudget)}
          description={`${campaigns.length} marka iş birliği`}
          accent="warning"
        />
        <StatCard
          title="Ajans Komisyon Geliri"
          value={formatCurrency(totalCommission)}
          description="Bütçe × Komisyon oranı"
          accent="success"
        />
        <StatCard
          title="Toplam Erişim / İzlenme"
          value={formatCompactNumber(totalViews)}
          description="Tüm kampanyalar toplamı"
          accent="default"
        />
      </div>

      {banner && <div className="form-success">{banner}</div>}

      <div className="filter-tabs" role="tablist">
        <button
          type="button"
          className={`filter-tab ${tab === "campaigns" ? "active" : ""}`}
          onClick={() => setTab("campaigns")}
        >
          🎬 Marka Kampanyaları ({campaigns.length})
        </button>
        <button
          type="button"
          className={`filter-tab ${tab === "creators" ? "active" : ""}`}
          onClick={() => setTab("creators")}
        >
          ⭐ Creator Havuzu ({creators.length})
        </button>
      </div>

      {tab === "campaigns" ? (
        <>
          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h3>
                  {cpEditingId !== null
                    ? "Kampanyayı Düzenle"
                    : "Yeni Marka-Creator Kampanyası"}
                </h3>
                <p className="panel-subtitle">
                  Bütçe, ajans komisyonu (%), teslim tarihi ve erişim/dönüşüm metriklerini yönetin.
                </p>
              </div>
            </div>

            <form className="campaign-form" onSubmit={handleCampaignSubmit}>
              <input
                type="text"
                placeholder="Kampanya adı *"
                value={cpName}
                onChange={e => setCpName(e.target.value)}
              />
              <select
                value={cpBrandId}
                onChange={e => setCpBrandId(e.target.value)}
              >
                <option value="">Marka / Müşteri seçin *</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.company} ({c.name})
                  </option>
                ))}
              </select>
              <select
                value={cpCreatorId}
                onChange={e => setCpCreatorId(e.target.value)}
              >
                <option value="">Creator seçin *</option>
                {creators.map(cr => (
                  <option key={cr.id} value={cr.id}>
                    {cr.name} ({cr.handle} · {cr.platform})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                placeholder="Kampanya bütçesi *"
                value={cpBudget}
                onChange={e => setCpBudget(e.target.value)}
              />
              <input
                type="number"
                min="0"
                max="100"
                placeholder="Ajans komisyonu (%)"
                value={cpCommission}
                onChange={e => setCpCommission(e.target.value)}
              />
              <select
                value={cpStatus}
                onChange={e => setCpStatus(e.target.value)}
              >
                <option value="Planlama">Planlama</option>
                <option value="Yayında">Yayında</option>
                <option value="Tamamlandı">Tamamlandı</option>
              </select>
              <input
                type="text"
                placeholder="Deliverable (örn: 1x YouTube + 2x Reels)"
                value={cpDeliverable}
                onChange={e => setCpDeliverable(e.target.value)}
              />
              <input
                type="date"
                value={cpDate}
                onChange={e => setCpDate(e.target.value)}
                aria-label="İçerik teslim tarihi"
              />
              <input
                type="number"
                min="0"
                placeholder="Erişim / İzlenme"
                value={cpViews}
                onChange={e => setCpViews(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Tıklama"
                value={cpClicks}
                onChange={e => setCpClicks(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Dönüşüm / Satış"
                value={cpConversions}
                onChange={e => setCpConversions(e.target.value)}
              />
              <div className="campaign-form-actions">
                <button type="submit">
                  {cpEditingId !== null ? "Kampanyayı Güncelle" : "Kampanya Oluştur"}
                </button>
                {cpEditingId !== null && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={resetCampaignForm}
                  >
                    İptal
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h3>Kampanya Listesi ({filteredCampaigns.length})</h3>
                <p className="panel-subtitle">
                  Otomatik komisyon, creator hak edişi, CPM ve CTR hesaplamaları
                </p>
              </div>
              <div className="filter-tabs">
                {["Tümü", "Planlama", "Yayında", "Tamamlandı"].map(st => (
                  <button
                    key={st}
                    type="button"
                    className={`filter-tab ${cpStatusFilter === st ? "active" : ""}`}
                    onClick={() => setCpStatusFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredCampaigns.length === 0 ? (
              <div className="empty-state">Gösterilecek kampanya yok.</div>
            ) : (
              <div className="campaign-cards">
                {filteredCampaigns.map(cp => {
                  const commission = Math.round(
                    (Number(cp.budget || 0) * Number(cp.commissionRate || 0)) / 100
                  );
                  const creatorPayout = Number(cp.budget || 0) - commission;
                  const ctr =
                    cp.views > 0
                      ? ((cp.clicks / cp.views) * 100).toFixed(2)
                      : "0.00";
                  const cpm =
                    cp.views > 0
                      ? Math.round((Number(cp.budget || 0) / cp.views) * 1000)
                      : 0;

                  return (
                    <div className="campaign-card" key={cp.id}>
                      <div className="campaign-card-head">
                        <div>
                          <div className="finance-title-row">
                            <h4>{cp.name}</h4>
                            <span
                              className={`badge ${
                                cp.status === "Tamamlandı"
                                  ? "badge-success"
                                  : cp.status === "Yayında"
                                    ? "badge-info"
                                    : "badge-warning"
                              }`}
                            >
                              {cp.status}
                            </span>
                          </div>
                          <p className="panel-subtitle">
                            🏢 {cp.brandName} · ⭐ {cp.creatorName}
                            {cp.deliverable ? ` · 📦 ${cp.deliverable}` : ""}
                            {cp.deliverableDate ? ` · 📅 ${cp.deliverableDate}` : ""}
                          </p>
                        </div>

                        <div className="campaign-actions">
                          <button
                            type="button"
                            className="btn-success btn-sm"
                            onClick={() => bookCommissionIncome(cp)}
                          >
                            Komisyonu Gelire İşle
                          </button>
                          <button
                            type="button"
                            className="btn-warning btn-sm"
                            onClick={() => editCampaign(cp)}
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            disabled={!isAdmin}
                            onClick={() => deleteCampaign(cp.id)}
                          >
                            Sil
                          </button>
                        </div>
                      </div>

                      <div className="campaign-metrics-grid">
                        <div className="metric-pill">
                          <span>Bütçe</span>
                          <strong>{formatCurrency(cp.budget)}</strong>
                        </div>
                        <div className="metric-pill">
                          <span>Ajans Komisyonu (%{cp.commissionRate})</span>
                          <strong className="text-success">
                            {formatCurrency(commission)}
                          </strong>
                        </div>
                        <div className="metric-pill">
                          <span>Creator Ödemesi</span>
                          <strong>{formatCurrency(creatorPayout)}</strong>
                        </div>
                        <div className="metric-pill">
                          <span>Erişim / Tıklama / Dönüşüm</span>
                          <strong>
                            {formatCompactNumber(cp.views)} / {formatCompactNumber(cp.clicks)} / {cp.conversions}
                          </strong>
                        </div>
                        <div className="metric-pill">
                          <span>CTR / CPM</span>
                          <strong>
                            %{ctr} · {cpm > 0 ? formatCurrency(cpm) : "-"}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h3>
                  {crEditingId !== null
                    ? "Creator Bilgilerini Düzenle"
                    : "Yeni İçerik Üreticisi Ekle"}
                </h3>
                <p className="panel-subtitle">
                  Platform, takipçi sayısı, etkileşim oranı ve gönderi bütçesini kaydedin.
                </p>
              </div>
            </div>

            <form className="creator-form" onSubmit={handleCreatorSubmit}>
              <input
                type="text"
                placeholder="Ad Soyad *"
                value={crName}
                onChange={e => setCrName(e.target.value)}
              />
              <input
                type="text"
                placeholder="@kullaniciadi *"
                value={crHandle}
                onChange={e => setCrHandle(e.target.value)}
              />
              <select
                value={crPlatform}
                onChange={e => setCrPlatform(e.target.value)}
              >
                {PLATFORMS.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Kategori (örn: Teknoloji)"
                value={crCategory}
                onChange={e => setCrCategory(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Takipçi sayısı"
                value={crFollowers}
                onChange={e => setCrFollowers(e.target.value)}
              />
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Etkileşim oranı (%)"
                value={crEngagement}
                onChange={e => setCrEngagement(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Gönderi ücreti"
                value={crRate}
                onChange={e => setCrRate(e.target.value)}
              />
              <input
                type="email"
                placeholder="E-posta"
                value={crEmail}
                onChange={e => setCrEmail(e.target.value)}
              />
              <div className="campaign-form-actions">
                <button type="submit">
                  {crEditingId !== null ? "Creator Güncelle" : "Creator Ekle"}
                </button>
                {crEditingId !== null && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setCrEditingId(null);
                      setCrName("");
                      setCrHandle("");
                    }}
                  >
                    İptal
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h3>Creator Havuzu ({filteredCreators.length})</h3>
              </div>
            </div>

            <div className="filter-bar">
              <input
                type="text"
                placeholder="Ad, @handle veya kategori ara..."
                value={crSearch}
                onChange={e => setCrSearch(e.target.value)}
              />
              <div className="filter-tabs">
                {["Tümü", ...PLATFORMS].map(pl => (
                  <button
                    key={pl}
                    type="button"
                    className={`filter-tab ${platformFilter === pl ? "active" : ""}`}
                    onClick={() => setPlatformFilter(pl)}
                  >
                    {pl}
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-grid">
              {filteredCreators.map(cr => (
                <div className="creator-card" key={cr.id}>
                  <div className="creator-card-top">
                    <div>
                      <h4>{cr.name}</h4>
                      <span className="creator-handle">{cr.handle}</span>
                    </div>
                    <span className="badge badge-info">{cr.platform}</span>
                  </div>
                  <div className="creator-stats">
                    <div>
                      <span>Takipçi</span>
                      <strong>{formatCompactNumber(cr.followers)}</strong>
                    </div>
                    <div>
                      <span>Etkileşim</span>
                      <strong>%{cr.engagementRate}</strong>
                    </div>
                    <div>
                      <span>Gönderi Ücreti</span>
                      <strong>{formatCurrency(cr.ratePerPost)}</strong>
                    </div>
                  </div>
                  <div className="creator-card-foot">
                    <span className="badge badge-neutral">{cr.category}</span>
                    <div className="campaign-actions">
                      <button
                        type="button"
                        className="btn-warning btn-sm"
                        onClick={() => editCreator(cr)}
                      >
                        Düzenle
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        disabled={!isAdmin}
                        onClick={() => deleteCreator(cr.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default CreatorCampaigns;
