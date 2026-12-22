import Footer from "../components/Footer";
import { pageTitle, usePageTitle } from "../utilities/pageTitle";

const DATENSCHUTZ_HTML = `
        <h1 class="font-display">
          Datenschutzerkl&auml;rung
        </h1>
        <p>
          Der Schutz Ihrer personenbezogenen Daten ist uns ein wichtiges
          Anliegen. Nachfolgend informieren wir Sie gem&auml;&szlig; Art. 13 und
          14 der Datenschutz-Grundverordnung (DSGVO) dar&uuml;ber, welche Daten
          beim Besuch dieser Website verarbeitet werden.
        </p>

        <h2 class="font-display">1. Verantwortliche Stelle</h2>
        <p>
          Verantwortlich f&uuml;r die Datenverarbeitung auf dieser Website ist:
        </p>
        <p>
          Sportverein Alemannia Thalexweiler e.V.<br />
          Alemaniastra&szlig;e 21<br />
          66822 Lebach<br />
          Deutschland
        </p>
        <p>
          Vertreten durch den Vorstand (die aktuellen Namen und &Auml;mter
          finden Sie im <a href="/Impressum">Impressum</a>).<br />
          Telefon: 0151 2222 8048<br />
          E-Mail:
          <a href="mailto:vorstand@svthalexweiler.de"
            >vorstand@svthalexweiler.de</a
          >
        </p>
        <p>
          Ein Datenschutzbeauftragter ist nicht bestellt, da die gesetzlichen
          Voraussetzungen hierf&uuml;r (Art. 37 DSGVO, &sect; 38 BDSG) nicht
          vorliegen.
        </p>

        <h2 class="font-display">2. Allgemeine Hinweise</h2>
        <p>
          Die &ouml;ffentliche Website verwendet keine Cookies zu Analyse-,
          Marketing- oder Trackingzwecken. Wir setzen keine Werbenetzwerke,
          keine Social-Media-Plugins mit eingebetteten Skripten und keine
          externen Kartendienste ein. Schriftarten werden lokal von unserem
          Server ausgeliefert. Aus diesem Grund ist kein Cookie-Banner
          erforderlich.
        </p>
        <p>
          Eine Nutzung unserer Website ist grunds&auml;tzlich ohne Angabe
          personenbezogener Daten m&ouml;glich. Soweit Sie uns freiwillig per
          E-Mail oder Telefon kontaktieren, verarbeiten wir die von Ihnen
          mitgeteilten Daten nur zur Bearbeitung Ihres Anliegens.
        </p>

        <h2 class="font-display">3. Hosting und Server-Logfiles</h2>
        <p>
          Die Website wird bei der Amazon Web Services EMEA SARL, 38 Avenue
          John F. Kennedy, L-1855 Luxemburg, betrieben. Die eingesetzte
          Infrastruktur (EC2, EBS und S3) befindet sich in der AWS-Region
          eu-central-1 (Frankfurt am Main). Mit Amazon Web Services besteht
          ein Vertrag &uuml;ber Auftragsverarbeitung gem&auml;&szlig; Art. 28
          DSGVO.
        </p>
        <p>
          Beim Aufruf unserer Website werden durch den Webserver und die
          eingesetzte Reverse-Proxy-Software automatisch technische
          Zugriffsdaten in Server-Logfiles erfasst. Dies sind insbesondere:
        </p>
        <ul>
          <li>IP-Adresse des anfragenden Endger&auml;ts,</li>
          <li>Datum und Uhrzeit des Zugriffs,</li>
          <li>aufgerufene Adresse und &uuml;bertragene Datenmenge,</li>
          <li>HTTP-Statuscode und verwendete Methode,</li>
          <li>Browser-, Betriebssystem- und Ger&auml;teinformationen (User-Agent),</li>
          <li>gegebenenfalls die zuvor besuchte Seite (Referrer).</li>
        </ul>
        <p>
          Die Verarbeitung dieser Daten erfolgt auf Grundlage unseres
          berechtigten Interesses nach Art. 6 Abs. 1 lit. f DSGVO an einem
          sicheren, stabilen und fehlerfreien Betrieb der Website sowie an der
          Aufkl&auml;rung von Angriffen und Missbrauch. Eine Zusammenf&uuml;hrung
          mit anderen Datenquellen oder eine Auswertung zu Werbezwecken findet
          nicht statt. Die Logdaten werden gel&ouml;scht, sobald sie f&uuml;r
          diese Zwecke nicht mehr erforderlich sind; die Speicherdauer betr&auml;gt
          grunds&auml;tzlich h&ouml;chstens 30 Tage, sofern kein konkreter
          Sicherheitsvorfall eine l&auml;ngere Aufbewahrung erfordert.
        </p>

        <h2 class="font-display">4. Cookielose Zugriffsstatistik</h2>
        <p>
          Wir z&auml;hlen ohne Cookies und ohne Personenbezug, wie oft die
          Bereiche Startseite, Spiele, Training, News und einzelne
          News-Artikel aufgerufen werden. Dazu sendet Ihr Browser beim Aufruf
          dieser Routen einen Aufruf an unseren eigenen Server
          (<code>/api/analytics/view</code>) mit dem Pfad der aufgerufenen
          Seite. Der Server speichert ausschlie&szlig;lich Tages- und
          Bereichssummen in unserer SQLite-Datenbank auf dem Server. IP-Adressen,
          Ger&auml;te- oder Nutzerkennungen werden dabei nicht gespeichert und es
          werden keine Nutzerprofile gebildet.
        </p>
        <p>
          Zur Abwehr von Missbrauch und &uuml;berm&auml;&szlig;igen Zugriffen
          begrenzt der Server die Anfrageh&auml;ufigkeit pro IP-Adresse
          vor&uuml;bergehend im Arbeitsspeicher (300 Anfragen pro Minute). Diese
          Information wird nicht dauerhaft gespeichert. Die Verarbeitung st&uuml;tzt
          sich auf unser berechtigtes Interesse an einer anonymen
          Reichweitenmessung und der Sicherheit unserer Website (Art. 6 Abs. 1
          lit. f DSGVO). Die aggregierten Z&auml;hldaten enthalten keinen
          Personenbezug und werden ohne Personenbezug vorgehalten.
        </p>

        <h2 class="font-display">5. Kontakt per E-Mail und Telefon</h2>
        <p>
          Auf dieser Website gibt es kein Kontaktformular. Wenn Sie uns per
          E-Mail oder Telefon kontaktieren, verarbeiten wir die von Ihnen
          mitgeteilten Angaben (z.&nbsp;B. Name, E-Mail-Adresse, Telefonnummer
          und Inhalt der Anfrage), um Ihr Anliegen zu bearbeiten.
        </p>
        <p>
          Die Verarbeitung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO,
          soweit Ihre Anfrage auf die Anbahnung oder Durchf&uuml;hrung eines
          Vertrags gerichtet ist, im &Uuml;brigen auf Grundlage unseres
          berechtigten Interesses an der Beantwortung von Anfragen (Art. 6 Abs.
          1 lit. f DSGVO). Eine Weitergabe an Dritte erfolgt nicht ohne Ihre
          Einwilligung, es sei denn, wir sind gesetzlich dazu verpflichtet.
        </p>
        <p>
          Die Daten werden gel&ouml;scht, sobald Ihr Anliegen abschlie&szlig;end
          bearbeitet ist und keine gesetzlichen Aufbewahrungspflichten
          entgegenstehen. Gesetzliche Aufbewahrungsfristen (z.&nbsp;B. aus dem
          Steuer- und Handelsrecht) bleiben unber&uuml;hrt. Bitte beachten Sie,
          dass die &Uuml;bertragung per E-Mail Sicherheitsl&uuml;cken aufweisen
          kann und ein l&uuml;ckenloser Schutz vor dem Zugriff durch Dritte
          nicht m&ouml;glich ist.
        </p>

        <h2 class="font-display">
          6. Vorstand, Vereinskommunikation und Admin-Bereich
        </h2>
        <p>
          Auf der Website ver&ouml;ffentlichen wir im Bereich &bdquo;Vorstand&ldquo;
          sowie im Impressum Namen, &Auml;mter, E-Mail-Adressen, Telefonnummern
          und Portr&auml;tfotos der Vorstands- und Ausschussmitglieder. Die
          Ver&ouml;ffentlichung erfolgt auf Grundlage unseres berechtigten
          Interesses nach Art. 6 Abs. 1 lit. f DSGVO an einer transparenten
          Vereinsorganisation und der Erreichbarkeit der Vereinsvertreter. Sie
          haben das Recht, aus Gr&uuml;nden Ihrer besonderen Situation
          Widerspruch gegen diese Verarbeitung einzulegen (Art. 21 DSGVO);
          wir entfernen die betroffenen Daten dann, soweit keine zwingenden
          Gr&uuml;nde entgegenstehen. Nach Beendigung des Amts werden die
          Daten aus dem &ouml;ffentlichen Bereich entfernt und gel&ouml;scht,
          soweit keine gesetzlichen Aufbewahrungspflichten bestehen.
        </p>
        <p>
          F&uuml;r die Pflege der Inhalte betreiben wir einen gesch&uuml;tzten
          Admin-Bereich unter <code>/admin</code>. Zugangsberechtigte
          Vorstandsmitglieder erhalten dort ein Benutzerkonto mit
          E-Mail-Adresse und Argon2id-gehashtem Passwort. Bei der Anmeldung
          werden zwei technisch notwendige Cookies gesetzt:
        </p>
        <ul>
          <li>
            <code>clubsoft_sid</code> &ndash; Sitzungskennung (HttpOnly, Secure,
            SameSite=Strict, Laufzeit bis zu 24 Stunden),
          </li>
          <li>
            <code>clubsoft_csrf</code> &ndash; Schutz vor Cross-Site-Request-Forgery
            (SameSite=Strict, Laufzeit bis zu 24 Stunden).
          </li>
        </ul>
        <p>
          Die Sitzung endet sp&auml;testens nach 30 Minuten Inaktivit&auml;t
          oder nach 24 Stunden. Diese Cookies sind f&uuml;r den sicheren Betrieb
          des Admin-Bereichs unbedingt erforderlich und werden auf Grundlage
          von &sect; 25 Abs. 2 TDDDG sowie Art. 6 Abs. 1 lit. f DSGVO
          verarbeitet. Eine Einwilligung ist hierf&uuml;r nicht erforderlich.
          Die Konten- und Sitzungsdaten werden bis zur L&ouml;schung des Kontos
          bzw. zum Ablauf der Sitzung gespeichert.
        </p>

        <h2 class="font-display">7. Instagram</h2>
        <p>
          Auf der News-Seite binden wir Beitr&auml;ge unseres Instagram-Kanals
          ein. Die Beitr&auml;ge werden serverseitig &uuml;ber die Instagram
          Graph API der Meta Platforms Ireland Limited, Merrion Road, Dublin 4,
          D04 X2K5, Irland, abgerufen. Dabei werden keine Daten unserer
          Websitebesucher an Meta &uuml;bermittelt.
        </p>
        <p>
          Die Bilder und Videos der Beitr&auml;ge werden jedoch direkt von
          Servern von Meta geladen, wenn Sie die News-Seite aufrufen. Dabei
          werden technisch notwendige Verbindungsdaten wie Ihre IP-Adresse,
          Browserinformationen, Zeitpunkt und gegebenenfalls die zuvor besuchte
          Seite an Meta Platforms Ireland Limited &uuml;bertragen. Die
          Einbindung erfolgt auf Grundlage unseres berechtigten Interesses an
          der Darstellung unserer &ouml;ffentlichen Instagram-Inhalte (Art. 6
          Abs. 1 lit. f DSGVO). Eine Einwilligung wird hierf&uuml;r nicht
          abgefragt; Sie k&ouml;nnen der Verarbeitung nach Art. 21 DSGVO
          widersprechen.
        </p>
        <p>
          Meta Platforms Ireland Limited kann Daten in die USA &uuml;bermitteln.
          Die &Uuml;bertragung st&uuml;tzt sich auf die
          Standardvertragsklauseln der EU-Kommission und, soweit das
          Unternehmen zertifiziert ist, auf das EU-US Data Privacy Framework
          (DPF). Weitere Informationen finden Sie in der
          Datenschutzerkl&auml;rung von Instagram:
          <a
            href="https://privacycenter.instagram.com/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >https://privacycenter.instagram.com/policy/</a
          >.
        </p>
        <p>
          Soweit Sie einen reinen Link zu Instagram anklicken, werden Daten erst
          nach dem Verlassen unserer Website an Instagram &uuml;bermittelt.
        </p>

        <h2 class="font-display">8. Spielplan und Tabelle (FuPa)</h2>
        <p>
          Die auf der Website angezeigten Spieltermine und Tabellen werden
          serverseitig von der FuPa-Plattform abgerufen. Dabei werden keine
          personenbezogenen Daten unserer Websitebesucher an FuPa
          &uuml;bermittelt.
        </p>

        <h2 class="font-display">9. Schriftarten und TLS-Verschl&uuml;sselung</h2>
        <p>
          Die verwendeten Schriftarten (Geist, Geist Mono und Newsreader)
          werden lokal auf unserem Server gespeichert und ausgeliefert. Eine
          Verbindung zu Google oder anderen Dritten findet dabei nicht statt.
        </p>
        <p>
          Diese Website nutzt aus Sicherheitsgr&uuml;nden eine SSL-/TLS-
          Verschl&uuml;sselung. Eine verschl&uuml;sselte Verbindung erkennen Sie
          daran, dass die Adresszeile Ihres Browsers mit &bdquo;https://&ldquo;
          beginnt.
        </p>

        <h2 class="font-display">10. Speicherdauer und Backups</h2>
        <p>
          Soweit in dieser Erkl&auml;rung keine speziellere Frist genannt ist,
          speichern wir personenbezogene Daten nur so lange, wie es f&uuml;r den
          jeweiligen Zweck erforderlich ist oder gesetzliche Aufbewahrungspflichten
          bestehen. Von der Website und der Datenbank werden w&ouml;chentliche
          Sicherungskopien in einem verschl&uuml;sselten S3-Bucket in der
          EU-Region erstellt und bis zu 84 Tage aufbewahrt; zus&auml;tzlich
          werden t&auml;glich EBS-Snapshots mit einer Aufbewahrung von bis zu
          7 Tagen angelegt. Gel&ouml;schte Daten k&ouml;nnen daher bis zum Ablauf
          dieser Sicherungsfristen in Backups verbleiben.
        </p>

        <h2 class="font-display">11. Ihre Rechte als betroffene Person</h2>
        <p>
          Sie haben gegen&uuml;ber uns nach Ma&szlig;gabe der gesetzlichen
          Bestimmungen folgende Rechte:
        </p>
        <ul>
          <li>Recht auf Auskunft (Art. 15 DSGVO),</li>
          <li>Recht auf Berichtigung (Art. 16 DSGVO),</li>
          <li>Recht auf L&ouml;schung (Art. 17 DSGVO),</li>
          <li>
            Recht auf Einschr&auml;nkung der Verarbeitung (Art. 18 DSGVO),
          </li>
          <li>Recht auf Daten&uuml;bertragbarkeit (Art. 20 DSGVO),</li>
          <li>
            Recht auf Widerspruch gegen die Verarbeitung auf Grundlage von
            Art. 6 Abs. 1 lit. f DSGVO (Art. 21 DSGVO),
          </li>
          <li>
            Recht auf Widerruf einer erteilten Einwilligung f&uuml;r die Zukunft
            (Art. 7 Abs. 3 DSGVO).
          </li>
        </ul>
        <p>
          Zur Aus&uuml;bung Ihrer Rechte gen&uuml;gt eine Nachricht an
          <a href="mailto:vorstand@svthalexweiler.de"
            >vorstand@svthalexweiler.de</a
          >. Eine automatisierte Entscheidungsfindung oder ein Profiling im
          Sinne des Art. 22 DSGVO findet nicht statt.
        </p>
        <p>
          Sie haben au&szlig;erdem das Recht, sich bei einer
          Datenschutz-Aufsichtsbeh&ouml;rde zu beschweren (Art. 77 DSGVO).
          F&uuml;r uns zust&auml;ndig ist:
        </p>
        <p>
          Unabh&auml;ngiges Datenschutzzentrum Saarland<br />
          Fritz-Dobisch-Stra&szlig;e 12<br />
          66111 Saarbr&uuml;cken<br />
          Telefon: 0681 94781-0<br />
          E-Mail:
          <a href="mailto:poststelle@datenschutz.saarland.de"
            >poststelle@datenschutz.saarland.de</a
          ><br />
          Web: <a href="https://www.datenschutz.saarland.de"
            >https://www.datenschutz.saarland.de</a
          >
        </p>

        <p>
          <em>Stand: Dezember 2026</em>
        </p>
`;

export default function DatenschutzPage() {
  usePageTitle(pageTitle("Datenschutzerkl\u00e4rung"));
  return (
    <div className="flex flex-1 flex-col justify-start overflow-auto">
      <div className="mt-10 flex w-full flex-col gap-10 md:mt-16">
        <header className="flex flex-col gap-3 px-6 md:px-20">
          <span className="section-eyebrow">Rechtliches</span>
        </header>
        <div
          className="prose prose-invert mx-auto w-full max-w-4xl px-6 pb-10 text-[14.5px] leading-[1.65] md:px-12 md:text-[15.5px]"
          style={{ color: "var(--ink-2)" }}
          dangerouslySetInnerHTML={{ __html: DATENSCHUTZ_HTML }}
        />
        <Footer />
      </div>
    </div>
  );
}
