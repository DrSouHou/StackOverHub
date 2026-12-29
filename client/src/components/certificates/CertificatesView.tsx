import React, { useState, useEffect } from 'react';
import { Certificate, Course } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Award,
  CheckCircle2,
  ShieldCheck,
  Search,
  ExternalLink,
  Printer,
  Copy,
  Check,
  Share2,
  Lock,
  Layers,
  Calendar,
  Download,
} from 'lucide-react';

export const CertificatesView: React.FC = () => {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [verifyInput, setVerifyInput] = useState('');
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const loadCertificates = async () => {
    try {
      const [data, coursesData] = await Promise.all([
        api.getCertificates(),
        api.getCourses().catch(() => []),
      ]);
      setCertificates(data);
      setEnrolledCourses(coursesData.filter((c) => Boolean(c.enrollment)));
      if (data.length > 0) {
        setSelectedCert(data[0]);
      } else {
        setSelectedCert(null);
      }
    } catch (err) {
      console.error('Failed to load certificates:', err);
    }
  };

  useEffect(() => {
    loadCertificates();
  }, [user]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;

    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const result = await api.verifyCertificate(verifyInput.trim());
      setVerificationResult(result);
    } catch (err) {
      setVerificationResult({ verified: false, error: 'Certificate identifier not found in the verified registry.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCopyVerification = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = (cert: Certificate) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const recipientName = cert.user?.fullName || user?.fullName || 'Learner';
    const skillName = cert.skill?.name || 'Verified Technical Skill';
    const domain = cert.skill?.domain || 'Software Engineering';
    const issued = new Date(cert.issueDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Outer surface (#E1D9BC) + inner cream alabaster canvas (#F0F0DB)
    ctx.fillStyle = '#E1D9BC';
    ctx.fillRect(0, 0, 1400, 920);

    ctx.strokeStyle = '#30364F';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1344, 864);

    ctx.fillStyle = '#F0F0DB';
    ctx.fillRect(52, 52, 1296, 816);

    ctx.strokeStyle = '#ACBAC4';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, 1296, 816);

    // Header badge
    ctx.fillStyle = '#30364F';
    ctx.fillRect(96, 96, 56, 56);
    ctx.fillStyle = '#F0F0DB';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SH', 124, 126);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#30364F';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('STACKOVERHUB', 170, 114);
    ctx.fillStyle = '#5F6978';
    ctx.font = '600 14px monospace';
    ctx.fillText('ACADEMIC & TECHNICAL CERTIFICATION BOARD', 170, 140);

    // Credential ID top-right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5F6978';
    ctx.font = '600 13px monospace';
    ctx.fillText('CREDENTIAL ID', 1304, 110);
    ctx.fillStyle = '#30364F';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(cert.certificateNumber, 1304, 138);

    // Divider
    ctx.strokeStyle = '#ACBAC4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 184);
    ctx.lineTo(1304, 184);
    ctx.stroke();

    // Main Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5F6978';
    ctx.font = '600 16px monospace';
    ctx.fillText('OFFICIAL CERTIFICATE OF TECHNICAL COMPETENCY', 700, 265);

    ctx.fillStyle = '#5F6978';
    ctx.font = '400 20px sans-serif';
    ctx.fillText('This credential certifies that', 700, 320);

    // Recipient Name
    ctx.fillStyle = '#30364F';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(recipientName, 700, 395);

    // Underline
    ctx.strokeStyle = '#ACBAC4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(420, 422);
    ctx.lineTo(980, 422);
    ctx.stroke();

    ctx.fillStyle = '#5F6978';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(
      'has successfully demonstrated practical engineering mastery and passed verified challenges in',
      700,
      475
    );

    // Skill Box
    ctx.fillStyle = '#E1D9BC';
    ctx.fillRect(300, 515, 800, 108);
    ctx.strokeStyle = '#ACBAC4';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(300, 515, 800, 108);

    ctx.fillStyle = '#30364F';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(skillName, 700, 558);

    ctx.fillStyle = '#5F6978';
    ctx.font = '600 16px monospace';
    ctx.fillText(`DOMAIN: ${domain.toUpperCase()}`, 700, 595);

    // Verified level
    ctx.fillStyle = '#3B6E52';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`✓ ${cert.criteriaLevel}`, 700, 672);

    // Footer divider
    ctx.strokeStyle = '#ACBAC4';
    ctx.beginPath();
    ctx.moveTo(96, 735);
    ctx.lineTo(1304, 735);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5F6978';
    ctx.font = '600 13px monospace';
    ctx.fillText('ISSUE DATE', 96, 770);
    ctx.fillStyle = '#30364F';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(issued, 96, 800);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5F6978';
    ctx.font = '600 13px monospace';
    ctx.fillText('SHA-256 VERIFICATION HASH', 1304, 770);
    ctx.fillStyle = '#30364F';
    ctx.font = '500 13px monospace';
    ctx.fillText(cert.verificationHash, 1304, 800);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `StackOverHub-Certificate-${cert.certificateNumber}.png`;
    a.click();
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none transition-colors">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-subtle-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight flex items-center gap-2 font-sans">
            <Award className="w-5 h-5 text-ink" />
            Verifiable Digital Skill Credentials
          </h1>
          <p className="text-xs text-ink-muted mt-0.5 font-sans">
            Cryptographically anchored skill certificates validated via practical code execution and instructor rubrics.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          {selectedCert && (
            <>
              <button
                type="button"
                onClick={() => handleDownloadPng(selectedCert)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-ink hover:bg-ink-dark text-canvas rounded-badge transition-colors shadow-subtle border border-ink font-semibold"
              >
                <Download className="w-3.5 h-3.5 text-accent-success" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-canvas hover:bg-surface border border-muted-ui text-ink rounded-badge transition-colors shadow-subtle"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Grid: Left Certificate Gallery & Card | Right Verification Checker & Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Certificate Card Display (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedCert ? (
            /* Craftsman Style Verifiable Certificate Card */
            <div
              id="certificate-print-area"
              className="bg-surface border-2 border-muted-ui rounded-card p-4 sm:p-8 shadow-card relative overflow-hidden transition-colors"
            >
              {/* Inner Editorial Double Border */}
              <div className="border border-muted-ui p-4 sm:p-6 bg-canvas rounded-sm relative">
                {/* Header Branding */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-6 border-b border-muted-ui gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded bg-ink text-canvas flex items-center justify-center font-mono font-bold text-base shadow-subtle">
                      SH
                    </div>
                    <div>
                      <div className="font-bold text-sm tracking-tight text-ink uppercase">
                        StackOverHub
                      </div>
                      <div className="text-[10px] font-mono text-ink-muted uppercase tracking-widest">
                        Academic & Technical Certification Board
                      </div>
                    </div>
                  </div>

                  <div className="text-left sm:text-right font-mono">
                    <span className="text-[10px] uppercase text-ink-muted block font-semibold">
                      Credential ID
                    </span>
                    <span className="text-xs font-bold text-ink bg-surface px-2 py-0.5 rounded border border-muted-ui inline-block">
                      {selectedCert.certificateNumber}
                    </span>
                  </div>
                </div>

                {/* Certificate Body */}
                <div className="text-center py-6 sm:py-8">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-ink-muted font-semibold block mb-2">
                    Official Certificate of Technical Competency
                  </span>
                  <p className="text-xs text-ink-muted mb-3 font-sans">This credential certifies that</p>

                  <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mb-2 underline decoration-muted-ui decoration-1 underline-offset-4 font-sans">
                    {selectedCert.user?.fullName || user?.fullName || 'Learner'}
                  </h2>

                  <p className="text-xs text-ink-muted max-w-lg mx-auto leading-relaxed mb-4 font-sans">
                    has successfully demonstrated practical engineering mastery, satisfied all validation criteria, and executed required technical challenges in
                  </p>

                  <div className="inline-block bg-surface border border-muted-ui px-4 py-2 rounded-card shadow-subtle mb-4">
                    <h3 className="text-sm sm:text-base font-bold text-ink tracking-tight font-sans">
                      {selectedCert.skill?.name || 'Distributed Backend & RBAC Security'}
                    </h3>
                    <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                      Domain: {selectedCert.skill?.domain || 'Backend Systems'}
                    </p>
                  </div>

                  <div className="text-xs font-mono text-accent-success font-semibold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{selectedCert.criteriaLevel}</span>
                  </div>
                </div>

                {/* Footer Validation & Signatures */}
                <div className="pt-4 sm:pt-6 border-t border-muted-ui grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-xs font-mono">
                  {/* Issue Date */}
                  <div>
                    <span className="text-[10px] text-ink-muted uppercase block">Issue Date</span>
                    <span className="font-semibold text-ink">
                      {new Date(selectedCert.issueDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* Tamper-Proof Cryptographic Hash */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-ink-muted uppercase">
                        SHA-256 Verification Hash
                      </span>
                      <button
                        onClick={() => handleCopyVerification(selectedCert.verificationHash)}
                        className="print-hide text-[10px] text-ink hover:underline flex items-center gap-1"
                      >
                        {copiedHash ? <Check className="w-3 h-3 text-accent-success" /> : <Copy className="w-3 h-3" />}
                        {copiedHash ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="font-mono text-[9px] text-ink truncate print:whitespace-normal print:break-all bg-surface p-1.5 rounded border border-muted-ui mt-1 select-all">
                      {selectedCert.verificationHash}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              No earned certificates yet. Complete learning path exercises to earn your first verifiable badge!
            </div>
          )}

          {/* User's Certificate List */}
          {certificates.length > 1 && (
            <div className="bg-surface border border-muted-ui rounded-card p-4">
              <span className="text-xs font-mono uppercase text-ink-muted font-bold block mb-3">
                Your Earned Credentials ({certificates.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {certificates.map((cert) => (
                  <div
                    key={cert.id}
                    onClick={() => setSelectedCert(cert)}
                    className={`p-3 rounded-badge border cursor-pointer transition-all ${
                      selectedCert?.id === cert.id
                        ? 'bg-canvas border-ink shadow-subtle'
                        : 'bg-surface-subtle hover:bg-canvas border-muted-ui'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted mb-1">
                      <span>{cert.certificateNumber}</span>
                      <span className="text-accent-success font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Valid
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-ink truncate">{cert.skill.name}</h4>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Public Verification Engine & Public Skill Portfolio (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Public Verification Box */}
          <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-card">
            <h3 className="text-xs font-bold text-ink font-mono uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-accent-success" />
              Verify Certificate Authenticity
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed mb-4 font-sans">
              Anyone, including recruiters and partner institutions, can verify credentials via Certificate ID or SHA-256 hash.
            </p>

            <form onSubmit={handleVerify} className="space-y-3 font-mono text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. CERT-SO-2026-X892"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge pl-8 pr-3 py-2 text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying || !verifyInput.trim()}
                className="w-full py-2 bg-ink text-canvas hover:bg-ink-dark rounded-badge font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 border border-ink"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-accent-success" />
                <span>Verify Credential in Registry</span>
              </button>
            </form>

            {/* Verification Result Dialog */}
            {verificationResult && (
              <div
                className={`mt-4 p-3 rounded-badge border text-xs font-mono ${
                  verificationResult.verified
                    ? 'bg-accent-success-soft border-accent-success text-accent-success'
                    : 'bg-accent-danger-soft border-accent-danger text-accent-danger'
                }`}
              >
                {verificationResult.verified ? (
                  <div>
                    <div className="flex items-center gap-1.5 font-bold mb-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Authentic & Valid Credential</span>
                    </div>
                    <div className="text-[11px] text-ink space-y-0.5 mt-2 pt-2 border-subtle-t">
                      <p><strong>Recipient:</strong> {verificationResult.certificate.learnerName}</p>
                      <p><strong>Skill:</strong> {verificationResult.certificate.skillName}</p>
                      <p><strong>Authority:</strong> {verificationResult.certificate.authority}</p>
                      <p><strong>Issued:</strong> {new Date(verificationResult.certificate.issueDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="font-bold flex items-center gap-1 mb-1">
                      <span>Verification Failed</span>
                    </div>
                    <p className="text-[11px] font-sans">{verificationResult.error}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Public Developer Skill Portfolio Preview */}
          <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-card">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-3">
              <h3 className="text-xs font-bold text-ink font-mono uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-accent-warning" />
                Public Skill Portfolio
              </h3>
              <span className="text-[10px] font-mono bg-canvas border border-muted-ui px-1.5 py-0.5 rounded text-ink font-semibold">
                Shareable
              </span>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed mb-4 font-sans">
              Your validated skill badges reflecting demonstrated hands-on technical abilities:
            </p>

            <div className="space-y-2.5">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  onClick={() => setSelectedCert(cert)}
                  className="p-2.5 bg-canvas hover:bg-surface-subtle rounded-badge border border-muted-ui flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink truncate">
                      {cert.skill?.name || 'Verified Technical Skill'}
                    </div>
                    <div className="text-[10px] font-mono text-ink-muted">
                      ID: {cert.certificateNumber}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-accent-success text-canvas font-bold flex-shrink-0">
                    Certified
                  </span>
                </div>
              ))}

              {enrolledCourses
                .filter(
                  (c) =>
                    !certificates.some(
                      (cert) =>
                        cert.course?.id === c.id ||
                        (cert.skill?.domain && cert.skill.domain.toLowerCase() === c.domain.toLowerCase())
                    )
                )
                .map((course) => (
                  <div
                    key={course.id}
                    className="p-2.5 bg-canvas rounded-badge border border-muted-ui flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ink truncate">{course.title}</div>
                      <div className="text-[10px] font-mono text-ink-muted">
                        Progress: {course.enrollment?.progressPercent || 0}% completed
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface border border-muted-ui text-ink font-bold flex-shrink-0">
                      {course.enrollment?.status || 'Enrolled'}
                    </span>
                  </div>
                ))}

              {certificates.length === 0 && enrolledCourses.length === 0 && (
                <div className="p-3 bg-canvas rounded-badge border border-muted-ui text-[11px] font-mono text-ink-muted text-center">
                  Enroll in a learning path and pass its Studio challenge to build your verified skill portfolio.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
