/**
 * The written tutorial: every feature, as one sentence saying what it is,
 * numbered steps naming the controls as the app labels them, and links
 * that open the place being described beside the tutorial.
 *
 * Plain data, so it can be tested: `tutorialContent.test.ts` checks that
 * every link route parses and that every keyboard chord in
 * `layout/shortcuts.ts` is explained here. Keys are written in square
 * brackets -- `[Ctrl]+[K]` -- and rendered as key caps by TutorialSection.
 *
 * Keep it factual. Say what a control is called, where it is, and what
 * happens. When a feature changes, its entry changes the same day.
 */

import { onWeb, onWindows, systemName } from "../../../lib/platform";

/** A page or section to open beside the tutorial (a route `parseRoute`
 * knows), a Bible reference, or a button in the top bar to press. */
export type TutorialLink =
  | { label: string; to: string }
  | { label: string; passage: { bookId: number; chapter: number; verse?: number } }
  | { label: string; press: "goto" | "search" | "shortcuts" | "layout" | "workspaces" | "add-pane" | "color-text" }
  | { label: string; tour: true };

export interface TutorialEntry {
  /** Stable, for the URL and the search. */
  id: string;
  title: string;
  /** One sentence: what this is. */
  what: string;
  /** Numbered steps; the first names where to start. */
  steps: string[];
  links?: TutorialLink[];
}

export interface TutorialCategory {
  title: string;
  entries: TutorialEntry[];
}

const DESKTOP_TUTORIAL: TutorialCategory[] = [
  {
    title: "Getting around",
    entries: [
      {
        id: "sidebar",
        title: "The sidebar",
        what: "The sidebar on the left lists the app's pages in five groups: Scripture, Look up (the lexicon, dictionary, encyclopedia and Factbook), Library (works others wrote), Notebook (what you write), and Devotion (reading plans, prayer, memory, the Psalter, and family worship), with Today above them and Settings below. A new install is asked what it came for and shows the pages for that; the rest wait under More.",
        steps: [
          "Click a page to open it in the pane you are working in. A page too wide for a narrow study pane opens in the widest pane instead.",
          "Click More, below the groups, for the pages not shown. Settings → Reading → Sidebar pages chooses which pages show, and “I use Sojourner for” changes them all at once.",
          "[Ctrl]+click (or middle-click) a page to open it in a new pane beside what you have.",
          "Click Collapse at the bottom to shrink the sidebar to icons; click the same button to bring the labels back.",
        ],
        links: [
          { label: "Today", to: "/today" },
          { label: "Bible", to: "/" },
        ],
      },
      {
        id: "today",
        title: "Start the day from Today",
        what: "Today is one page over everything: eight blocks in a fixed order, and any block with nothing to show stays hidden. A new install opens on it.",
        steps: [
          "Click Today, the first item in the sidebar. The app opens here the first time; after that it opens as you left it.",
          "Continue reading shows where you left off, with the first verse as a teaser; click it to carry on.",
          "Today's plan lists the day's reading-plan readings with a checkbox each.",
          "Family worship shows what the family reads, sings, learns, memorizes and prays for next, with Begin and Gather round. Until it is set up it is a one-time invitation; Not now puts it away.",
          "This Sunday shows the sermon coming up, its prep stage, and how much of it is written.",
          "Due for review counts the memory cards waiting today.",
          "Pray for names the three people longest unprayed for, each with a Prayed button.",
          "Bookmarks and Recent chapters list what you marked and what you read last.",
          "To open on Today at every launch: Settings → Reading → Open on → Today.",
        ],
        links: [
          { label: "Today", to: "/today" },
          { label: "Settings → Reading", to: "/settings?section=preferences" },
        ],
      },
      {
        id: "goto",
        title: "Jump to a passage",
        what: "The Go to box takes a reference, a Strong's number, or a word and opens it.",
        steps: [
          "Press [Ctrl]+[K], or click Go to in the top bar.",
          "Type a reference such as John 3:16 or Rom 8, and press [Enter].",
          "With nothing typed, the list shows the passages you read most recently.",
          "Type a Strong's number such as G26 or H430 to open the lexicon entry, or a word to search the lexicon and dictionary for it.",
        ],
        links: [{ label: "Open the Go to box", press: "goto" }],
      },
      {
        id: "commands",
        title: "Run any command from the keyboard",
        what: "Every action in the app is a command in the Go to box, each showing its shortcut when it has one.",
        steps: [
          "Press [Ctrl]+[K]+[>], that is, open Go to and type > first.",
          "Type part of the command's name: next chapter, paragraph mode, bookmark, search, start reading plan, new prayer entry, new sermon, back up now, a Settings section, a layout, a workspace, or a pane command.",
          "Press [Enter] to run it.",
          "Typing part of a command's name without the > offers it alongside references and terms.",
        ],
        links: [{ label: "Open the Go to box", press: "goto" }],
      },
      {
        id: "search",
        title: "Search everything",
        what: "One search box looks across Scripture, commentary, your notes, prayers, resources, the confessions, the encyclopedia, your sermons, and your illustrations, each on its own tab.",
        steps: [
          "Press [Ctrl]+[F], or click Search in the top bar.",
          "Type your words. Plain words are all required; put a phrase in \"quotes\" for an exact phrase; write word1 OR word2 for either; write -word or -\"a phrase\" to leave it out; group with (parentheses).",
          "More operators: love ~5 God finds the two within five words; +love finds that form only, not loved; +LORD matches the capitals too; lov* finds any word beginning so; /pattern/ is a regular expression over one translation. Click the ? beside the box for the full list, each with an example to try.",
          "Filters can be typed in the box, so a saved search keeps them: in:psalms, in:rom8, in:nt, in:gospels; t:kjv,geneva for translations; c:henry for a commentary; G26 or H2617 for every verse with that Strong's number; red: for the words of Christ; has:note, has:highlight or color:yellow for your own marks; since:2026-01 for notes and prayers.",
          "Type a reference such as Jn 3:16 and the first row goes there. Romans 8 love searches Romans 8 for love.",
          "The line under the box says how the search was read. Suggestions appear as you type; [Tab] takes the first.",
          "Switch tabs across the top to see each kind of result with its count. All blends them, Scripture first.",
          "On the Scripture tab, choose which translation to search: the one you are reading, all of them, or any one. The Commentary tab chooses a commentary the same way. The testament and book lists write in: into the box.",
          "Tick Whole words to stop son from finding song. With an older translation, Older spellings also finds shew for show and the -eth endings.",
          "Counts by book and translation run down the side; click one to narrow to it. The concordance button lines every hit up on its matched word.",
          "The copy button copies the results as a list of references or with their text, or sends them all to the open sermon.",
          "When nothing matches, the search suggests the nearest words the translations use.",
          "Use [↓] and [↑] to move through results and [Enter] to open one; [Ctrl]+click opens in a new pane.",
          "Click Save beside the box to keep a query one click away. The dock button moves the search into a pane beside the reading, where it stays while you open result after result.",
        ],
        links: [{ label: "Open Search", press: "search" }],
      },
      {
        id: "shortcuts",
        title: "Keyboard shortcuts",
        what: "The shortcut sheet lists every key the app answers to, grouped by where it applies.",
        steps: ["Press [Ctrl]+[/] at any time, or click the keyboard icon at the right of the top bar.", "Press [Esc] to close it."],
        links: [{ label: "Open the shortcuts", press: "shortcuts" }],
      },
      {
        id: "history",
        title: "Go back to where you were",
        what: "Each pane keeps its own history, like a browser tab.",
        steps: ["Press [Alt]+[←] to go back and [Alt]+[→] to go forward in the pane you are working in.", "The arrows at the top left of the window do the same."],
      },
    ],
  },
  {
    title: "Reading the Bible",
    entries: [
      {
        id: "chapter-nav",
        title: "Move a chapter at a time",
        what: "The reading toolbar above the text picks the book and chapter.",
        steps: [
          "Use the book and chapter dropdowns in the reading toolbar, or the arrows beside them.",
          "Press [Ctrl]+[[] for the previous chapter and [Ctrl]+[]] for the next.",
          "At the end of a chapter, a card offers the next and previous chapters; click it to keep reading ([Ctrl]+click opens it in a new pane).",
        ],
        links: [{ label: "Bible", to: "/" }],
      },
      {
        id: "select-verse",
        title: "Select a verse; linked panes follow",
        what: "Selecting a verse tells every linked study pane which verse to show.",
        steps: [
          "Click anywhere on a verse to select it. Cross references, confession proofs, and the encyclopedia move to it, and the commentary entry that covers it is highlighted.",
          "With nothing focused, press [↓] or [↑] (or j and k) to select the next or previous verse; the pane scrolls to keep it in view.",
          "Press [Home] to select the first verse and End the last.",
          "Press [Enter] to open the selected verse's menu.",
          "A second Bible pane in the same link group scrolls to the selected verse too.",
        ],
        links: [{ label: "Bible", to: "/" }],
      },
      {
        id: "verse-menu",
        title: "Act on a whole verse",
        what: "The verse menu holds everything that acts on one verse.",
        steps: [
          "Right-click a verse, click its verse number, or select it and press [Enter].",
          "Choose highlight, underline, add a note, copy, compare translations, add to Scripture memory, or bookmark.",
        ],
      },
      {
        id: "highlight-text",
        title: "Highlight or underline a span",
        what: "Any selected text can be highlighted in one of five named colors or underlined.",
        steps: [
          "Select text with the mouse. A small toolbar appears above the selection.",
          "Click a color, the underline, the note icon, or copy. A selection across several verses highlights those verses whole.",
          "Rest the pointer on a color button to see its name (Promise, Command, Doctrine, Prayer, and Warning to start). Rename them under Settings → Reading → Highlight colors.",
          "The Highlights page lists every highlight grouped by color, with its text and reference. Filter by color or book; click a reference to jump to it.",
        ],
        links: [
          { label: "Highlights", to: "/highlights" },
          { label: "Settings → Reading", to: "/settings?section=preferences" },
        ],
      },
      {
        id: "compare",
        title: "Compare translations",
        what: "Compare opens the same chapter in another translation in a linked pane, so both turn pages together.",
        steps: [
          "Click Compare in the reading toolbar and pick a translation.",
          "The new pane opens beside the text, in the same link group, and follows chapter and verse.",
          "To compare one verse in every translation at once, choose Compare from the verse's menu.",
          "In the New Testament, the Compare window can also set the Greek editions side by side: choose Greek editions: differences. Words an edition reads differently are marked; click one to see that place in every edition. It compares printed editions, not manuscripts.",
        ],
        links: [{ label: "Bible", to: "/" }],
      },
      {
        id: "translations",
        title: "Change translation, and add your own",
        what: "Historic and modern English translations, the Hebrew and Greek texts, the Septuagint and the Vulgate ship with the app; a copyrighted translation can be added from your own file.",
        steps: [
          "Click the translation's code in the reading toolbar (KJV, to begin with) and pick another from the menu, which gives each one's code and full name. Each Bible pane keeps its own choice. The list is grouped: Historic English, Modern English, and Greek, Hebrew and Latin.",
          "The Hebrew Old Testament (WLC) reads right to left. The Greek New Testament comes in five editions: the Textus Receptus behind the KJV, the Byzantine text, the SBL Greek New Testament, Westcott–Hort and Tregelles. All of them follow English chapter and verse numbering, so they line up with the English beside them.",
          "Double-click a Greek or Hebrew word for its Strong's entry. Search finds Greek and Hebrew typed without accents or vowel points.",
          "To add a translation you own (NASB, NKJV, NLT, and the like are not bundled: they are in copyright), go to Settings → Library and click Add file. Zefania XML is detected automatically.",
          "The Library page marks such a translation as imported on this computer; sharing it is your own arrangement with its publisher.",
          "Click Rescan import folders after copying files into the imports folder by hand.",
        ],
        links: [{ label: "Settings → Library", to: "/settings?section=library" }],
      },
      {
        id: "text-size",
        title: "Text size, spacing, font, and theme",
        what: "One set of reading preferences applies to the Bible, commentary, confessions, and dictionary text.",
        steps: [
          "Click the Aa button in the reading toolbar, or open Settings → Reading.",
          "Press [Ctrl]+[=] for larger text and [Ctrl]+[-] for smaller, two pixels at a time; [Ctrl]+[0] resets to 18px. [Ctrl]+scroll over the text does the same.",
          `Theme offers Match ${systemName}, Light, Sepia, Dark, True black (OLED), High contrast, and High contrast, dark.`,
          onWindows
            ? "Accent color → Windows accent uses the color from Windows Settings → Personalization → Colors, adjusted per theme to stay readable."
            : "Accent color → System accent uses the accent chosen in your desktop's settings (KDE, or GNOME 47 and later), adjusted per theme to stay readable.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "accessibility",
        title: "Accessibility",
        what: "High contrast themes, a dyslexia-friendly font, and reduced motion.",
        steps: [
          "Theme: choose High contrast or High contrast, dark for pure black and white with strong borders.",
          "Font: choose Dyslexia-friendly (the OpenDyslexic face) under Font.",
          `Settings → Reading → Accessibility → Reduce motion turns off transitions and the toast slide. ${onWindows ? "Windows'" : "The system's"} own reduce-motion setting is honored without it.`,
          "All three are also commands in the Go to box.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "view-options",
        title: "Paragraph mode, verse numbers, red letters",
        what: "How the chapter is laid out, per pane.",
        steps: [
          "Click the sliders button in the reading toolbar.",
          "Paragraph mode runs verses together as prose; Show verse numbers and Words of Jesus in red are switches. Only his quoted words turn red.",
          "The same menu prints the chapter.",
          "Settings → Reading → Bible text holds the defaults, plus Show highlights, Show note markers, and Show original words and parsing in interlinear view.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "color-text",
        title: "Color text",
        what: "Every person, place, time and number colored by what it is: Who? What? Where? When? How many?",
        steps: [
          "Click Color text in the reading toolbar (in a narrow pane, it is in the ... menu). Click it again to turn it off. Each Bible pane has its own.",
          "God is purple (the Father violet, the Son plum, the Holy Spirit indigo), angels and demons olive, people blue, animals and plants teal, places green, time brown, numbers crimson. Within a family, the most specific words are brightest: Jerusalem, then city, then there.",
          "Click a colored word for what it is and every verse where it has that color; a person or place also opens in the Factbook or on the map.",
          "The strip under the toolbar shows how much of each family the chapter holds. Click a family to hide or show it. In this chapter lists everyone and everywhere the chapter names; pick one to ring it wherever it stands.",
          "The menu beside the button turns on Who's speaking: God's words in small capitals, Scripture quoted in a speech in italics, speech within speech a shade lighter.",
          "It works in every translation, the KJV's coloring carried to the others word by word and to the Greek and Hebrew through Strong's numbers.",
          "Search with tag:son, tag:places or speaker:god to find verses by what they name or who speaks.",
          "Settings → Reading → Bible text can underline each family in its own style (for telling the colors apart without seeing them) and color sermon passages and family worship, which then asks Who? What? Where? of the reading.",
        ],
        links: [
          { label: "Try it in Genesis 22", passage: { bookId: 1, chapter: 22 } },
          { label: "Turn color text on or off", press: "color-text" },
          { label: "Settings → Reading", to: "/settings?section=preferences" },
        ],
      },
      {
        id: "find",
        title: "Find a word in the chapter",
        what: "Each pane has its own find bar for the chapter it shows.",
        steps: [
          "Press [Ctrl]+[G], or click the find button in the reading toolbar, and type.",
          "Every match is marked and counted; [Enter] and [Shift]+[Enter] step through them.",
          "Tick Whole word to narrow the match.",
          "Press [Esc] to close the bar and clear the marks.",
        ],
      },
      {
        id: "focus-mode",
        title: "Focus mode",
        what: "Focus mode hides everything but the pane you are in.",
        steps: ["Press [F11], or click the expand button in the reading toolbar.", "Press [Esc] to bring the sidebar and top bar back."],
      },
      {
        id: "bookmarks",
        title: "Bookmarks",
        what: "A bookmark marks a chapter or a selected verse for jumping back.",
        steps: ["Press [Ctrl]+[D], or click the bookmark button in the reading toolbar, to add or remove one.", "Click the same button to list every bookmark; click one to go there. Today lists them too."],
        links: [{ label: "Today", to: "/today" }],
      },
      {
        id: "quotations",
        title: "Where the New Testament quotes the Old",
        what: "The Cross references pane shows a verse's quotations first, with their words in the translation you are reading.",
        steps: [
          "Open Cross references from the study panes and select a verse.",
          "On a verse of the Old Testament, Quoted in lists every place the New Testament quotes it. Try Psalm 110:1.",
          "On a verse of the New, Quotes from lists the passages it quotes. Try Hebrews 1:5.",
          "Click a passage to open it; [Ctrl]+click opens it in a new pane.",
          "Compare the Septuagint appears under a quotation that follows the Septuagint, the Old Testament in Greek. It marks the words the two Greek texts have alike and gives Brenton's English beneath. Try Hebrews 10:5.",
          "All of Psalms, at the head of the list, opens the Quotations page on that book.",
          "Alludes to, and Alluded to in on a verse of the Old Testament, list where the words are taken up without being quoted, as Revelation does on nearly every page. Try Revelation 1:13. The list is Westcott and Hort's, of 1882, and where to draw the line is a matter of judgment.",
        ],
        links: [{ label: "Bible", to: "/" }],
      },
      {
        id: "preview",
        title: "Preview a reference",
        what: "Resting on any Scripture reference shows the passage in a small card.",
        steps: [
          "Hover a reference (or Tab to it) in cross references, confession proofs, commentary, notes, dictionary entries, reading plans, or the Harmony.",
          "Click Open in the card to go there; [Ctrl]+click Open to put it in a new pane.",
          "Press [Esc] or move away to close it.",
          "The card keeps to the window: near an edge it opens the other way, a long passage scrolls inside it, and scrolling the page closes it.",
        ],
      },
      {
        id: "read-aloud",
        title: "Read aloud",
        what: "The app reads a chapter, a commentary, or a book with a neural voice that ships with it, following along as it reads.",
        steps: [
          "Click the speaker button in the reading toolbar, or Read aloud on a commentary or a book. A commentary starts at the entry on screen, and a book at the page you are on, not at its first word.",
          "To start somewhere else, select a few words in the Bible and click Read aloud from here in the toolbar above them, or choose it from the verse menu. Each commentary entry has a small speaker that reads from it; in an EPUB or MOBI book, select words and click From selection beside Read aloud. A PDF's text cannot be selected, so a PDF starts at the page on screen, and a click on a paragraph moves the voice there.",
          "The player bar appears at the bottom of the window with play, pause, next, and previous.",
          "While it reads, click a verse, a commentary paragraph, or a paragraph of the book to move the voice there. The page follows the voice, turning as it goes.",
          "Jump to a passage, the list button in the player bar, lists every passage of the reading; type words or a heading to find one, and click it to go there.",
          `Click the speed button in the bar for the settings: Engine (the bundled neural voice, or the voices installed in ${onWindows ? "Windows" : "the system"}), Voice, Speed, Pitch, and how the current word is highlighted.`,
          "Continue into the next chapter turns the page and keeps reading; Stop after is a sleep timer that fades the voice out over its last ten seconds.",
          "References are read as a reader says them: John viii. 23 is John 8, verse 23, and Roman numerals and ordinals such as 1st are said as words.",
        ],
        links: [
          { label: "Bible", to: "/" },
          { label: "Books", to: "/resources" },
        ],
      },
      {
        id: "pronunciation",
        title: "Correct how a name is said",
        what: "Your own respellings for names the voice gets wrong, kept with your data.",
        steps: [
          "Open the player's settings (the speed button in the player bar) and tick Say biblical names properly.",
          "Under Fix a pronunciation, which appears once that is ticked, type the word as it is written, then the way it should be said in the box beside it, and click Add: one entry per name.",
          "Entries live in your database, so they survive a reinstall and travel with backups.",
        ],
      },
      {
        id: "copy",
        title: "Copy verses",
        what: "Copying uses the layout you chose once, everywhere.",
        steps: [
          "Copy from the selection toolbar or the verse menu.",
          "Settings → Reading → When copying verses picks text only, text then reference, reference then text, or a Markdown quote, and whether the translation code is included.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
    ],
  },
  {
    title: "Panes",
    entries: [
      {
        id: "panes-open",
        title: "Open a study pane",
        what: "A study pane sits beside the text and follows the verse you select.",
        steps: [
          "Click one of the study panes on the right edge of the window (Collapse at its foot folds the names away to icons, and the same button brings them back): Commentary, Cross references, Encyclopedia for passage, People and places, Cited in your library, Timeline for passage, Confessions on this passage, Atlas, My study, and in the Psalms the Metrical Psalter for passage. Press [Ctrl]+[B] to add a Commentary pane or focus the study pane that is open.",
          "The new pane opens to the right of the one you are in, or below it when that pane is narrow.",
          "The pane's ⋯ menu offers Show instead, which changes what it shows to any page.",
        ],
        links: [{ label: "Bible", to: "/" }],
      },
      {
        id: "panes-new",
        title: "Open anything in a new pane",
        what: "Anything that can be clicked can be opened beside what you are reading instead of replacing it.",
        steps: [
          "[Ctrl]+click (or middle-click) a sidebar item, a reference, a cross reference, a note link, or a search result.",
          "Use the new pane button on a reference preview card.",
          "In the Go to box, type > and Open … in a new pane for any page.",
          "The workspace holds up to eight panes.",
        ],
      },
      {
        id: "panes-header",
        title: "The pane header",
        what: "With more than one pane, each has a header: a grip, a link-group letter, its title, and buttons.",
        steps: [
          "Click anywhere in a pane to focus it; the focused pane has an accent line under its header, and shortcuts, Back and Forward, and the address act on it.",
          "Press [Ctrl]+[1] to [Ctrl]+[8] to focus panes in reading order: left to right, top to bottom.",
          "The ⋯ menu changes the content, splits the pane, swaps it with a neighbor, maximizes it, or closes it. The × closes it.",
          "Double-click the header to give the pane the whole area; double-click again or press [Esc] to bring the others back.",
        ],
      },
      {
        id: "panes-split",
        title: "Split a pane",
        what: "Any pane can be split to the right or downward, leaving an empty slot that offers to add content.",
        steps: [
          "Press [Ctrl]+[\\] to split the focused pane to the right, or [Ctrl]+[Shift]+[\\] to split it downward. The ⋯ menu has Split right and Split down.",
          "In the empty slot, click Add content… and pick a page, drag a pane in, or [Ctrl]+click any link to open it there.",
          "Click the × in the empty slot's corner to close it again.",
          "Drag the rule between any two panes to resize them; every rule is independent. With the rule focused, [←] [→] or [↑] [↓] move it by keyboard.",
        ],
      },
      {
        id: "panes-drag",
        title: "Move a pane by dragging",
        what: "The dotted grip at the left of a pane's header moves the pane anywhere.",
        steps: [
          "Press on the grip and drag. A chip with the pane's name follows the pointer.",
          "Drop on the left, right, top, or bottom edge of another pane to split that pane and put the dragged pane there. The half it will take is shown as you hover.",
          "Drop on the middle of another pane to add the dragged pane as a tab of that pane.",
          "Press [Esc] while dragging to cancel.",
        ],
      },
      {
        id: "panes-tabs",
        title: "Tabs in a pane",
        what: "A pane holding several pages shows them as tabs in its header.",
        steps: [
          "The + beside a pane's title or tabs opens a new tab in that pane: a copy of the pane, or any other kind of pane. [Ctrl]+[T] opens a copy of the focused pane as a new tab. Tabs count toward the workspace's eight panes.",
          "Click a tab to show it; [←] and [→] with a tab focused move between them. Each tab has a × to close it.",
          "Drag a tab by itself: between other tabs to reorder, onto another pane's edge to split it out, or onto a pane's middle to move it there.",
          "Move this tab to its own pane in the ⋯ menu splits it out to the right.",
          "A quick arrangement with fewer slots than panes puts the extra panes in the last slot as tabs.",
        ],
      },
      {
        id: "panes-side-panels",
        title: "Side panels in a pane",
        what: "Pages with a list or contents beside them (the Atlas, Encyclopedia, Dictionary, Lexicon, Factbook, Confessions, a commentary's contents, a book's contents, a sermon's outline, and search's counts by book) keep that list in a side panel you can size and fold away.",
        steps: [
          "Drag the panel's inner edge to make it wider or narrower; double-click the edge to put it back to its usual width. Each kind of panel remembers its width.",
          "The round button on the panel's edge folds it to a thin strip with its name; click the strip to open it again.",
          "A panel never takes more than half its pane. In a narrow pane it folds itself away once there is something beside it to read, and opening it there applies to that pane only.",
        ],
      },
      {
        id: "panes-layout",
        title: "Quick arrangements",
        what: "The layout button applies a template to the panes you have: one pane, two columns, two plus one, three columns, three plus one, two by two, or two by three.",
        steps: [
          "Click the layout button in the top bar (the grid icon beside Workspaces) and pick a template.",
          "Panes fill the template in reading order; extras become tabs in its last slot.",
          "The template is a starting point: split, drag, and resize afterwards however you like.",
          "If the window is narrower than the arrangement needs, a hint bar says so; stack some panes as tabs, or pick a smaller template.",
        ],
        links: [{ label: "Open the layout menu", press: "layout" }],
      },
      {
        id: "panes-workspaces",
        title: "Workspaces: save and switch arrangements",
        what: "A workspace is the panes and their arrangement, saved under a name.",
        steps: [
          "Click Workspaces in the top bar.",
          "Presets: Devotion (the Bible alone), Sermon prep (Bible, Matthew Henry, Sermons, and My study in a two by two, all in group A), Word study (Bible, Interlinear, and Lexicon side by side), and Family worship (the family worship page alone).",
          "Click Save current as… to keep what you have open under a name; each saved row has rename and delete buttons.",
          "Switching keeps the chapter you are reading in every Bible pane that shares a link group with one in the new arrangement.",
          "Saved workspaces are stored with your data, so they survive a reinstall and travel with backups. The workspace you have open always comes back on launch.",
        ],
        links: [{ label: "Open the Workspaces menu", press: "workspaces" }],
      },
      {
        id: "panes-link",
        title: "Link groups",
        what: "The letter at the left of a pane header says which panes follow each other.",
        steps: [
          "Panes in one group (A, B, or C) follow each other's passage: click a verse in a group-A Bible and every group-A commentary, cross-reference, and confession pane moves to it, while a Bible pane in group B stays put.",
          "Click the letter to move a pane between groups, or to unlink it (a dash).",
          "A pane you open from another pane joins that pane's group.",
          "A sermon pane leads its group without following it: the passage under your cursor turns the panes beside it, and a verse clicked there never moves the manuscript.",
        ],
      },
      {
        id: "panes-error",
        title: "If a pane shows an error",
        what: "A view that fails shows a card in its pane; the rest of the workspace keeps working.",
        steps: ["Click Try again on the card.", "If it fails again, change the pane to another page from its ⋯ menu and use Settings → Data & backups → Open logs folder to find the crash log to send along."],
        links: [{ label: "Settings → Data & backups", to: "/settings?section=backups" }],
      },
    ],
  },
  {
    title: "Notes",
    entries: [
      {
        id: "notes-add",
        title: "Add a note",
        what: "A note attaches to a verse or a highlight; a chapter note attaches to the chapter.",
        steps: [
          "From the selection toolbar or the verse menu, choose the note icon.",
          "Write in the editor. A note attached to a highlight shows a small note icon next to the highlighted text.",
          "Chapter notes are behind the note icon in the reading toolbar.",
        ],
        links: [{ label: "Notes", to: "/notes" }],
      },
      {
        id: "notes-templates",
        title: "Start a note from a template",
        what: "An empty note offers headed sections to start from.",
        steps: [
          "While a note is empty, click Start from… in its toolbar.",
          "Pick Observation / Interpretation / Application, Question and answer, Sermon outline, or Prayer response.",
          "Rename, reorder, edit, or add templates under Settings → Reading → Note templates.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "notes-find",
        title: "Find your notes later",
        what: "The Notes page lists every note with the verse it was written on.",
        steps: ["Open Notes in the sidebar.", "Sort by Bible order or date; search; filter by tag."],
        links: [{ label: "Notes", to: "/notes" }],
      },
      {
        id: "notes-mentions",
        title: "Notes that mention a verse",
        what: "A reference written inside any note marks that verse wherever you read it.",
        steps: ["Write a reference such as Romans 8:28 in a note.", "That verse gets a faint dot by its number in the text.", "A My study pane lists such notes under Mentioned in."],
      },
      {
        id: "mine",
        title: "My study: your notes beside the text",
        what: "The My study pane shows everything of yours on the chapter you are reading.",
        steps: [
          "Click My study on the right edge.",
          "Notes, chapter notes, and highlights appear in verse order, with the selected verse's items pinned to the top, then notes elsewhere that mention this chapter under Mentioned in, then the sermons preached from or quoting it.",
          "Each note has Edit and Jump; New note for v. N writes a note on the selected verse.",
        ],
        links: [{ label: "My study", to: "/study/mine" }],
      },
      {
        id: "trash",
        title: "Get a deleted note back",
        what: "Deleted notes, chapter notes, and prayer entries wait in the Trash for thirty days.",
        steps: [
          "Click Undo on the toast right after deleting.",
          "Later, open Settings → Data & backups → Trash, and click Restore or Delete permanently on any item.",
          "The Notes and Prayer pages show a small Trash link while it holds something of theirs.",
        ],
        links: [{ label: "Settings → Data & backups", to: "/settings?section=backups" }],
      },
    ],
  },
  {
    title: "Original languages",
    entries: [
      {
        id: "interlinear",
        title: "Interlinear",
        what: "The Hebrew or Greek beside the English it translates, word by word, as a table in its own pane.",
        steps: [
          "Click Interlinear in the reading toolbar.",
          "Each verse is a line of the KJV and a table under it, as on the Blue Letter Bible: a row for each Hebrew or Greek word, with the KJV phrase that translates it, its Strong's number, the word with its root and the root in letters (ἀρχῇ ἀρχή archḗ), and its parsing in words (Verb · aorist active imperative · 2nd sg). Where one phrase translates several words, the rows after its first show an arrow up to it. Words matched to no phrase, mostly ones the English leaves untranslated such as an article, come at the foot of the verse with a dash for the English.",
          "The switch at the top chooses the layout: Table, in the English's order; In Greek order (In Hebrew order in the Old Testament), the same table in the order the original was written; or English only.",
          "The root beside each word is its Strong's entry's headword, so the number, the root and its letters always agree. Every word is shown as the text has it, with its vowel points and accents. In the Old Testament, the Cantillation switch beside the layout takes the Hebrew accents off (as the Blue Letter Bible's Show Cantillation Marks does) and leaves the vowel points; it holds wherever the app shows a Hebrew word.",
          "Click a row to see its word's lexicon entry in a popup; Full lexicon entry opens the Lexicon page with a concordance of every verse using that word.",
          "Rest the pointer on a row, or reach it with [Tab], for the whole parsing and the prefixes and suffixes written on the word.",
          "The popup has a Parsing section: the word as written, its parsing, and a row for each term (aorist, piel, construct). Click a term for what it means.",
          "English only is the same choice as turning off Settings → Reading → Bible text → Show original words and parsing in interlinear view.",
        ],
        links: [
          { label: "Interlinear", to: "/interlinear" },
          { label: "Settings → Reading", to: "/settings?section=preferences" },
        ],
      },
      {
        id: "word-lookup",
        title: "Look up a word while reading",
        what: "A Strong's entry for any word in the text, without switching to interlinear.",
        steps: [
          "Double-click a word in the Bible text.",
          "The popup shows the Strong's entry. The tagging follows the KJV's wording, so it matches best there; when a word cannot be matched, the popup offers to search the lexicon for it.",
          "In the Greek or Hebrew text, the popup also parses the word you double-clicked, and in English it parses the Greek or Hebrew word the English stands for when the verse has only the one: each term has a row that opens to say what it means.",
          "From the popup, open the word's study, or its entry in each full lexicon that has it.",
          "A proper name opens the Factbook entry for the person or place that verse means: the Zechariah of 2 Chronicles 24, not a list of every Zechariah.",
          "In an English Bible the popup ends with the word in Webster's 1828 dictionary, the English of the King James Version's readers: prevent is to go before, conversation is manner of life, let is to hinder. A form like prevented, maketh or spake is found under its verb. More shows every entry in full; Open in Webster opens the Dictionary page on it.",
        ],
      },
      {
        id: "lexicon",
        title: "Lexicon",
        what: "Strong's Hebrew and Greek with Thayer's, and behind them the full lexicons: Brown–Driver–Briggs for Hebrew, Abbott-Smith and Liddell–Scott–Jones for Greek, and STEPBible's brief lexicons for both.",
        steps: [
          "Open Lexicon in the sidebar.",
          "Search by English meaning, transliteration, or Strong's number (H1, G25).",
          "Above an entry, a row of buttons switches between Strong's and each lexicon that has the word. The Strong's popup offers the same buttons.",
          "To search every lexicon at once, open Search and choose the Lexicons tab. Greek and Hebrew words can be typed without accents or vowel points.",
          "Each entry lists a concordance of the verses that use the word.",
        ],
        links: [{ label: "Lexicon", to: "/lexicon" }],
      },
      {
        id: "word-study",
        title: "Word study",
        what: "One Hebrew or Greek word, studied: how often it occurs, where, how the KJV renders it, the forms it takes with their parsing, the words it comes from and gives rise to, and every occurrence.",
        steps: [
          "Double-click a word in the text, or click one in the interlinear, and choose Word study in the popup. A lexicon entry has the same button.",
          "The counts are of the Hebrew Old Testament and the Greek New Testament (Textus Receptus) themselves, not of any English translation.",
          "Click a rendering to list only the verses where the KJV renders the word that way; click a bar or a book to list only that book's.",
          "Forms in the text gives each form's parsing in words, and every occurrence has its own; click a parsing for what each of its terms means.",
          "The occurrence list shows each verse in the translation you are reading; the list beside it switches translation.",
          "The send-to-sermon button puts a short summary of the study into the open sermon.",
        ],
        links: [{ label: "Word study", to: "/wordstudy" }],
      },
      {
        id: "factbook",
        title: "Factbook: people and places",
        what: "A page for every person, place and named thing in the Bible: which Zechariah a verse means, who his father was, every verse that names him, and what the encyclopedia and dictionaries say.",
        steps: [
          "Double-click a name in the text. The popup names the person or place that verse means; click it to open the Factbook entry.",
          "Or open Factbook in the sidebar and type a name, or search for it and choose the People and places tab.",
          "An entry lists the forms of the name in English, Hebrew and Greek (click one for its word study), the family as links, every verse by book, and the encyclopedia article and dictionary entries inline. A place opens in the atlas.",
          "For the chapter you are reading, add the People and places pane: it follows the passage and lists everyone and everywhere the chapter names, those in the selected verse first.",
          "The identifications and family links are STEPBible's (Tyndale House, CC BY 4.0).",
        ],
        links: [{ label: "Factbook", to: "/factbook" }],
      },
      {
        id: "timeline",
        title: "Timeline",
        what: "Every major event of the Bible on one line, from Creation to Paul in Rome, and church history after it to the present: the eras, the kings of Judah and Israel side by side, and where the chapter you are reading falls.",
        steps: [
          "Open Timeline in the sidebar. Wheel to zoom about the pointer; drag, or [Shift]+wheel, to move along it; or pick an era from the list. All shows the whole line; Bible frames the Bible's years, and AD 30–present frames church history. Zoomed out, the larger events show first; zoom in for the rest.",
          "The strip under the line is the whole timeline, with the view as a window on it: drag the window to move, drag either edge of it to zoom, or press anywhere on the strip to go there.",
          "With the timeline focused (click it, or Tab to it), [+] and [-] zoom, [←] and [→] move along it, PageUp and PageDown move a screen at a time, and [Home] and End go to its ends.",
          "Click an event for the verses that record it, the people (to the Factbook) and places (to the atlas), and the atlas journeys of its era. The search box above finds an event or a name.",
          "Church history runs in violet under the Bible's events: 296 events in ten eras, from the apostles to the present, councils and creeds, writings, missions, and lives. Click one for what happened, the source that dates it quoted in its own words (Schaff, the Nicene and Post-Nicene Fathers, and others), and, where there is one, a link to the confession it produced or to the book in your library.",
          "Untick Church history at the top to leave the line at the Bible's events; every timeline remembers the choice.",
          "Beside the text, add the Timeline for passage pane: it follows the chapter, marks its years, and lists the events it records.",
          "The Bible's dates are approximate, as the Theographic Bible Metadata gives them (a traditional chronology, Ussher's for the early ages). Church history's are its sources' own; c. marks one they give as approximate.",
        ],
        links: [
          { label: "Timeline", to: "/timeline" },
          { label: "Timeline for passage", to: "/study/timeline" },
        ],
      },
      {
        id: "grammar-search",
        title: "Search by grammar",
        what: "Find every word with a given parsing, such as every aorist imperative in Ephesians, without knowing any code letters.",
        steps: [
          "Open Search and choose the Grammar tab.",
          "Pick the Greek New Testament or the Hebrew Old Testament, then any of the fields: part of speech, tense, voice, mood, person, number, gender, case, and for Hebrew the stem and state.",
          "Type a word to narrow it: a Strong's number (G3056) or the word itself, with or without accents or vowel points.",
          "Choose a book to search just that book. Each result shows the matching words with their parsing and the verse in the translation you are reading.",
        ],
        links: [{ label: "Open Search", press: "search" }],
      },
      {
        id: "dictionary",
        title: "Dictionary",
        what: "Short entries on people, places, and topics from Easton's and Smith's, merged where both cover a headword; and, kept apart from them, Webster's 1828 dictionary of the English language.",
        steps: [
          "Open Dictionary in the sidebar; browse by letter or search.",
          "The box above the list reads from both dictionaries or from either alone. Easton's has about 1,300 headwords Smith's lacks and Smith's about 1,850 Easton's lacks.",
          "An entry spelled differently by the two (Abel-meholah, Abelmeholah) is one entry with both articles, found by either spelling.",
          "Scripture references inside an entry are clickable; where the encyclopedia covers the same headword, a link at the top offers the fuller article.",
          "The tabs at the top of the list, Bible dictionaries and Webster 1828, switch between the two works, and the page remembers which you chose. Webster's has 69,580 entries: type a word to look it up (prevented, letteth and spake find their verbs) and search the definitions, or browse a letter a page at a time.",
        ],
        links: [
          { label: "Dictionary", to: "/dictionary" },
          { label: "Webster 1828", to: "/dictionary/webster" },
        ],
      },
      {
        id: "encyclopedia",
        title: "Encyclopedia",
        what: "The International Standard Bible Encyclopedia (1915), edited by James Orr: 9,349 articles.",
        steps: [
          "Open Encyclopedia in the sidebar. Browse by letter down the left, or search; the search looks inside the articles as well as at their titles.",
          "Every Scripture citation is a link that previews the verse. References to other articles are underlined with dots; click one to go there.",
          "Long articles get a Contents list built from their headings, beside the text when the pane is wide and folded into a box at the top when it is narrow.",
          "Click Send to sermon on an article to quote it in the open sermon; select a passage first to quote only that.",
        ],
        links: [{ label: "Encyclopedia", to: "/encyclopedia" }],
      },
      {
        id: "encyclopedia-passage",
        title: "What the encyclopedia says about the chapter you are reading",
        what: "An Encyclopedia for passage pane lists the articles that discuss the open chapter, ranked by how much of each article is about it.",
        steps: [
          "Click Encyclopedia for passage on the right edge, beside a Bible pane.",
          "Each article shows which verses it cites. Select a verse and the articles on that verse move to the top.",
        ],
        links: [{ label: "Encyclopedia for passage", to: "/study/encyclopedia" }],
      },
    ],
  },
  {
    title: "Atlas",
    entries: [
      {
        id: "atlas",
        title: "The map",
        what: "A map of the biblical world with 1,342 places, each with coordinates, its modern identification where there is one, and every verse that names it.",
        steps: [
          "Open Atlas in the sidebar.",
          "Drag to pan and scroll to zoom, or use the buttons at the top right; the third one returns to the whole map. With the map focused, the arrow keys pan and + and − zoom.",
          "Search or scroll the list on the left, or click a dot on the map. The place's details come up on the right with every verse that names it; click a verse to open the passage.",
          "Beneath the list are switches for place names and region borders, and a size for the names.",
        ],
        links: [{ label: "Atlas", to: "/atlas" }],
      },
      {
        id: "atlas-follow",
        title: "The map follows your reading",
        what: "An Atlas pane beside a Bible pane marks the places named in the open chapter.",
        steps: ["Open the Atlas beside a Bible pane in the same link group.", "The chapter's places are marked in the accent color and framed. Open Acts 17 and Thessalonica, Berea, and Athens light up together."],
        links: [{ label: "Atlas", to: "/atlas" }],
      },
      {
        id: "atlas-journeys",
        title: "Journeys",
        what: "Fourteen routes through Scripture, from Abraham's travels and the Exodus to Paul's journeys and the voyage to Rome.",
        steps: ["Click the Journeys tab in the Atlas.", "Each leg is numbered on the map and listed with the verse that records it."],
        links: [{ label: "Atlas", to: "/atlas" }],
      },
      {
        id: "atlas-confidence",
        title: "How sure the map is",
        what: "Each place carries a confidence, and uncertain borders are drawn as a soft wash inside a dashed line.",
        steps: [
          "Faded dots are places whose location is probable, possible, or proposed rather than certain; the detail panel says which, and how many modern sites have been proposed.",
          "Region borders come from scholarly estimates; the selected region is drawn most clearly.",
        ],
      },
    ],
  },
  {
    title: "Confessions",
    entries: [
      {
        id: "westminster",
        title: "Browse the Westminster Standards",
        what: "The Westminster Confession and the Larger and Shorter Catechisms, with their Scripture proofs; the creeds and the Three Forms of Unity; and for families, the Catechism for Young Children (1840) and the Directory for Family-Worship (1647).",
        steps: [
          "Open Confessions in the sidebar.",
          "Pick a document, then a chapter or question, or browse by doctrinal topic on the Topics tab.",
          "Each section's proofs are numbered in the text and listed beneath it; click one to open the passage.",
        ],
        links: [{ label: "Confessions", to: "/westminster" }],
      },
      {
        id: "confessions-passage",
        title: "From the Bible side",
        what: "A Confessions pane shows where the Standards cite the verse you selected.",
        steps: ["Click Confessions on this passage on the right edge, beside a Bible pane.", "Select a verse; the sections that cite it are listed, and under Taught in Guided study the Reformed Doctrine lessons that expound it."],
        links: [{ label: "Confessions for passage", to: "/study/confessions" }],
      },
    ],
  },
  {
    title: "Books (and audio and video)",
    entries: [
      {
        id: "resources-add",
        title: "Add a book or a recording",
        what: "Books holds your own EPUB, PDF, and MOBI books and your audio and video files, beside the books on your shelves.",
        steps: [
          "Open Books in the sidebar and click Add resource for one file, or Import folder for every recognized file under a folder.",
          "The title and author are read from the file when it is added: an EPUB's metadata, a PDF's document properties, a recording's tags. The file name is the fallback.",
          "For a folder import, the author is the file's parent folder, so an Author/Book.epub layout works well.",
          "Books are indexed as they are added, so search can look inside them.",
        ],
        links: [{ label: "Books", to: "/resources" }],
      },
      {
        id: "resources-organize",
        title: "Find your way around the library",
        what: "The page filters by kind and groups by shelf, by author, by when things were added, or by topic.",
        steps: [
          "Click All, Books, Audio, or Video across the top; each shows its count.",
          "Group by Shelf (the default) lists each installed shelf, Puritan and Reformed, Church Fathers and the rest, with its books sorted into subjects: Sermons, Theology, Commentary & exposition, Christian life, and so on. Your own books and recordings come last, under your tags.",
          "The other groupings: Author (Speaker on the Audio and Video tabs), Recently added, or Topic.",
          "Click a group heading to expand it; Expand all opens every group.",
          "Every shipped book comes with a subject, so Topic and the Topics row above the list work from the start. Click a topic to show only what carries it; add your own tags to any item in its row.",
          "A recording shows its length and file type; click the play button to open it.",
        ],
        links: [{ label: "Books", to: "/resources" }],
      },
      {
        id: "resources-edit",
        title: "Correct a title or author",
        what: "Any item's title and author can be changed, including a shipped book.",
        steps: [
          "Click the ⋮ on the item's row and choose Edit details….",
          "Change the title or the author (Speaker for a recording); existing authors are suggested as you type. Click Save.",
          "Items with no author are grouped under No author yet. Click Set author for all… on that heading to give every item in the group one author at once.",
          "An edit to a shipped book is kept across upgrades.",
        ],
        links: [{ label: "Books", to: "/resources" }],
      },
      {
        id: "resources-book",
        title: "Read a book",
        what: "A book opens as a page on a desk, with its chapters listed beside it.",
        steps: [
          "Click a book's title. It opens at the place you last read; the position is stored with your data.",
          "The zoom buttons above the page make the page larger or smaller: [Ctrl]+scroll over the page, or [Ctrl]+[=] and [Ctrl]+[-] while the book has focus, do the same; the arrows button fits the page to the pane's width.",
          "The type button above the page sets text size, spacing, font, and how wide a line runs, and can show the book exactly as its publisher styled it.",
          "[Space] and PageDown turn the page, carrying on into the next chapter; PageUp goes back; [←] and [→] jump a chapter; [Home] and End go to the top and bottom of the chapter.",
          "The bar underneath shows how far through the book you are and can be dragged to anywhere in it. Contents in the sidebar lists the chapters (the list icon when the pane is narrow).",
          "Read aloud, in the sidebar or as the speaker above the page, reads from the page you are on and turns the pages as it goes; click a paragraph to move the voice there. See Read aloud under Reading the Bible.",
        ],
        links: [{ label: "Books", to: "/resources" }],
      },
      {
        id: "resources-pdf",
        title: "PDF zoom and find",
        what: "A PDF shows one page at a time with its own zoom and a find box for the page.",
        steps: [
          "The bar above the page zooms in and out; click the percentage to fit the page to the pane's width.",
          "Type in Find on this page: every match is marked; [Enter] and [Shift]+[Enter] step through them; [Esc] clears.",
          "To search a whole book, use the main search instead.",
        ],
      },
      {
        id: "resources-media",
        title: "Play a recording",
        what: "Audio and video play in the pane with a speed control.",
        steps: [
          "Click the recording's title, or its play button.",
          "Choose a speed under the player: 0.75×, 1×, 1.25×, 1.5×, or 2×.",
          "Click Link to current passage in the sidebar while it plays to link the passage to that moment; the link opens the recording at that time.",
        ],
      },
      {
        id: "resources-link",
        title: "Link a resource to a passage",
        what: "A linked resource appears under the chapter's title while reading that passage.",
        steps: [
          "Open the resource and click Link to current passage in its sidebar. The passage is whatever the Bible pane beside it is on.",
          "Link to another resource, below it, connects two resources to each other.",
          "In the Bible, the Related row under the chapter title lists linked resources and, from your topic tags, resources Suggested by topic tag.",
        ],
      },
      {
        id: "resources-searchable",
        title: "A book marked not searchable",
        what: "A book whose text could not be read is still in the library; it just cannot be searched inside.",
        steps: [
          "Click the amber not searchable label on the row to read the file again. The label says how it went.",
          "A PDF made of page images has no words to index; it still opens and reads normally.",
        ],
      },
      {
        id: "book-library",
        title: "The book library: shelves to install",
        what: "The library comes as separate packs, one per shelf: Puritan and Reformed works, the Church Fathers, ancient literature (Josephus, Philo, 1 Enoch, the Roman historians), and the nineteenth century (Schaff, Edersheim). Install any or all.",
        steps: [
          "Download the packs you want from the Sojourner releases page (or copy them from a USB stick). Nothing is fetched from inside the app.",
          "Open Settings → Library packs and click Install from file…, once for each pack. It takes a minute or two; you can keep reading meanwhile.",
          "Each shelf is listed with its size and can be removed on its own. Installing a newer pack for a shelf you have replaces it; the other shelves are not touched.",
          "Installed books show a Library badge in Books: read, search, tag, and link them like any other, though they cannot be removed one at a time.",
          "If a shelf is removed, books you had notes or tags on show Not installed; everything you wrote about them is kept, and comes back if you install it again.",
        ],
        links: [
          { label: "Settings → Library packs", to: "/settings?section=books" },
          { label: "Books", to: "/resources" },
        ],
      },
      {
        id: "citations",
        title: "Cited in your library",
        what: "Every book on your installed shelves, and every book of your own, that cites the verse you are reading: Augustine and Chrysostom on it, Josephus beside it, the Puritans preaching it.",
        steps: [
          "A small book icon and number after a verse shows how many times your library cites it. Click it to list them.",
          "Or add the Cited in your library pane beside the text: it follows the passage, grouped by shelf, each with the words around the reference.",
          "Click a citation to open the book at that place, with the reference marked.",
          "Install more shelves (Church Fathers, Ancient literature, Nineteenth century) from Settings → Library packs. Your own books are indexed too once their text has been read.",
        ],
        links: [{ label: "Settings → Library packs", to: "/settings?section=books" }],
      },
    ],
  },
  {
    title: "Prayer",
    entries: [
      {
        id: "prayer-journal",
        title: "Journal entries",
        what: "A prayer entry is written in the ACTS pattern or as free writing, with a passage attached if you like.",
        steps: ["Open Prayer in the sidebar and click New entry.", "Choose ACTS (Adoration, Confession, Thanksgiving, Supplication) or free writing.", "Attach a passage to keep a promise beside the prayer. Add tags, and click a tag later to filter the list."],
        links: [{ label: "Prayer", to: "/prayer" }],
      },
      {
        id: "prayer-list",
        title: "Prayer list",
        what: "People and requests, kept apart from journal entries, with a record of when each was prayed for.",
        steps: [
          "Click the Prayer list tab on the Prayer page and add a person or request.",
          "Click Prayed today to log it; click Answered to archive it with a note of how God answered.",
          "Anyone not prayed for in fourteen days gets an amber marker; change the number in Nudge after … days. Sort by Longest since prayed to put the most neglected first.",
          "Click Print to print the list grouped by category with a box beside each name.",
        ],
        links: [{ label: "Prayer", to: "/prayer" }],
      },
    ],
  },
  {
    title: "Psalter",
    entries: [
      {
        id: "psalter",
        title: "Sing a psalm",
        what: "The Psalter page sets each psalm of the 1650 Scottish Metrical Psalter under a tune to sing, on a page of its own with no Bible needed beside it.",
        steps: [
          "Open Psalter in the sidebar (under Devotion). It opens at the psalm you had last.",
          "Choose a psalm from the Psalm list at the top, or step with the arrows either side of it; [Ctrl]+[[] and [Ctrl]+[]] turn the psalm while the Psalter has focus. The book button opens the psalm in the Bible.",
          "In the Go to box, type ps 23: under the passage comes Psalm 23 in the Psalter. Open the Psalter is a command there too.",
          "Where a psalm has more than one setting, buttons above the tune choose between them.",
          "Choose a tune from the list (the psalm keeps your choice), click Play, and set the tempo and the pitch. Play sings every stanza in turn from the one shown, the staff following the words; turn off the repeat button to sing only the stanza shown. The download button saves the tune as MIDI.",
          "Hide the words, under the staff, folds the psalm's full text away so the staff stays in view; Show all stanzas brings it back.",
          "The zoom buttons, [Ctrl]+scroll, or [Ctrl]+[=] and [Ctrl]+[-] make the staff and words larger, for a family reading from across the room; click the percentage to reset.",
          "The Tunes tab lists every tune the Psalter carries, by metre. Click Play beside one to hear it, or its name for its staff.",
          "Beside a Bible open in the Psalms, the Metrical Psalter for passage pane on the right edge follows the chapter instead.",
        ],
        links: [
          { label: "Psalter", to: "/psalter" },
          { label: "Psalm 23", to: "/psalter/23" },
          { label: "Tunes", to: "/psalter/tunes" },
        ],
      },
    ],
  },
  {
    title: "Family worship",
    entries: [
      {
        id: "family-start",
        title: "Set up family worship",
        what: "Family worship is a guided few minutes for the household: a reading, a psalm to sing, a catechism question, and prayer, one step at a time.",
        steps: [
          "Open Family worship in the sidebar (under Devotion), or click Take a look on Today.",
          "New to it? Choose a catechism (the Catechism for Young Children for little ones, the Shorter Catechism for older children) and click Start the first four weeks: 28 short readings, Psalms 100, 23, 117 and 1 a week each, and a new question every other time.",
          "Or click Or choose our own reading, psalm and catechism, and set them under What we use.",
          "The page's New to family worship? section has short counsel for beginners, and Further reading opens the Directory for Family-Worship (1647) and J. W. Alexander's Thoughts on Family-Worship (1847).",
        ],
        links: [{ label: "Family worship", to: "/family" }],
      },
      {
        id: "family-gather",
        title: "Gather",
        what: "Begin walks the family through the steps; Gather round does the same filling the screen in large type, for the table or a television.",
        steps: [
          "Click Begin (or Gather round) on the Family worship page or on Today, or type begin family worship in the Go to box.",
          "Read shows the passage with Read aloud, and questions to talk about (faith, love and hope, or your family's own). Sing shows the psalm from the 1650 Scottish Psalter with its tune: press Play and sing along. Catechism asks tonight's question and goes over the last few; click Show the answer. Memorize, when the family has a memory verse, shows it to say together: whole the first two times, then with words hidden, then only first letters (Show the words brings it back). Pray gives an order to follow, the names to pray for, and the Lord's Prayer.",
          "Click a step's name to jump to it, or Next and Back. In Gather round, [→] and [←] move, [Ctrl]+[=] and [Ctrl]+[-] change the size, and [Esc] leaves full screen.",
          "Click Amen at the end: the day is logged, the reading and the catechism move on for next time, and a prayer is logged for each name still ticked. Undo on the notice takes it back.",
        ],
        links: [{ label: "Family worship", to: "/family" }],
      },
      {
        id: "family-settings",
        title: "What the family uses",
        what: "The family keeps its own place in its reading plan, apart from your own plans, and moves on only when it gathers: a missed day waits where you left it.",
        steps: [
          "Under What we use on the Family worship page, choose the reading plan and the next day, the psalm of the week (or turn singing off), the catechism, where you are in it and how often a new question comes, and whose names to pray for: everyone on the prayer list or one category.",
          "Memory verse: type a verse to learn together, or pick one of the suggestions for little ones. It is said at every gathering. Move on to a new one when it is learned, and click Keep it in the Memory deck to put it in the Family set on the Memory page so it keeps coming round.",
          "Talk about it holds the questions asked after every reading: one each on faith, love and hope to start. Reword them, move them up or down, remove one, or add your own, up to eight. Reset to the defaults brings the three back.",
          "After a week on one psalm the page offers to move on or keep it. When a plan or a catechism is finished it offers what to do next.",
          "The last five weeks shows a dot for each day the family gathered. There are no streaks.",
          "Print this week prints one sheet: the next seven readings with the questions to talk about, the psalm's words, the week's catechism questions and answers, the memory verse, and the names to pray for.",
          "Start over at the bottom clears the setup; the log is kept.",
        ],
        links: [
          { label: "Family worship", to: "/family" },
          { label: "Prayer list", to: "/prayer" },
        ],
      },
    ],
  },
  {
    title: "Guided study",
    entries: [
      {
        id: "guide-courses",
        title: "Take a course",
        what: "Guided study holds two courses: the Westminster Shorter Catechism, a question at a time, and Reformed Doctrine, tracks of modules of lessons to read and work through. Neither counts days; go at your own pace.",
        steps: [
          "Open Guided study in the sidebar (under Devotion). The cards at the top choose the course; click Begin or Continue.",
          "In the Shorter Catechism course each lesson is a list of steps. A step's button opens what it needs beside the lesson, and the step ticks itself when its work is done: a highlight, a note, a memory card. Click a step's number to tick it yourself.",
          "In Reformed Doctrine each lesson is read through. Every Scripture reference in it opens the Bible beside the lesson, and every reference to the Confession or the Catechisms opens the Confessions.",
          "This week, at the top of a Reformed Doctrine lesson, lists what the lesson asks: read the assigned Scripture (each passage is a button), read the lesson, learn the catechism question (Learn Question adds it to Memory), and answer the review questions in the boxes at the end. Each ticks itself, and any can be ticked by hand.",
          "Where a lesson says Your turn, write your answer in the box before reading on. What you write is kept with your progress.",
          "Lay out the panes for this lesson puts the lesson, the Bible and the Confessions side by side. Further reading offers Open in your library for a book your library has.",
          "Click Finish this lesson at the end. Today shows the next lesson of the course you were in last.",
          "Click a verse with Confessions on this passage open on the right edge: under Taught in Guided study are the Reformed Doctrine lessons that expound it.",
        ],
        links: [{ label: "Guided study", to: "/guide" }],
      },
      {
        id: "guide-assessments",
        title: "Assessments and examinations",
        what: "Each module of Reformed Doctrine ends with an assessment, and each track with an examination, marked as the course marks them. Nothing is locked: take them when you are ready.",
        steps: [
          "Part A is multiple choice. Answer every question and click Check my answers: each shows the right answer, the lesson it comes from, and why the best wrong answer is wrong. Take Part A again starts it over.",
          "Part B asks for short answers. Once you have written one, its grading guide shows beneath it; mark your answer Satisfactory or Not yet.",
          "Part C asks for an essay or a longer answer. Once written, tick each standard of the rubric it meets.",
          "The card at the top shows what passing needs and where you are. An assessment is passed when all three parts are, and it stays passed.",
          "The course asks you to read your answers with an elder or a mature believer: tick the box on the card when you have. On the desktop, Print my answers prints them with the key, the guides and the rubric to take with you, and Print my notebook on the course page prints everything you have written.",
          "Tick I lead a class through these lessons on the course page, and each assessment offers Print a blank copy and Print the key and guides. Print this lesson, on any lesson, prints the whole lesson with room for the answers.",
        ],
        links: [{ label: "Guided study", to: "/guide" }],
      },
    ],
  },
  {
    title: "Memory",
    entries: [
      {
        id: "memory-add",
        title: "Add a verse to memorize",
        what: "A memory card is a passage in one translation, reviewed on a schedule that spaces out as you get it right.",
        steps: [
          "Open Memory in the sidebar and type a reference under Add a verse, a passage, or a whole psalm, such as Philippians 4:6-7 or Psalm 23.",
          "Choose the Translation: the box starts on the one you are reading, and Reader's translation follows whichever Bible you have open (the KJV until you have opened one).",
          "Choose a Practice mode and click Add.",
          "Or right-click any verse while reading and choose Add to Scripture memory; the card takes that pane's translation.",
          "Each card in the deck shows its translation code; change it there, or mid-practice from the card's header.",
          "Tick Also practise where it is, or click Where on a card's row, and every other time the card shows you the words and asks for the reference instead.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
      {
        id: "memory-passages",
        title: "Learn a passage a part at a time",
        what: "Four verses or more, or a whole chapter, are learned a few verses at a time, then said all through.",
        steps: [
          "Add a passage such as Psalm 23 or Romans 8:28-39. Learn it decides by length; choose All at once, or one to four verses at a time, to decide yourself.",
          "The first part comes into the deck at once. When you have recalled it twice running, the next part is added, and once every part is learned, the whole passage, to say through.",
          "Passages, a part at a time lists each one with a bar showing its parts. Add the next part now is for when you already know the part you are on; Practise runs all of its parts.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
      {
        id: "memory-sets",
        title: "Ready-made sets, and your own",
        what: "Add a whole set at once: the Romans Road, For little ones, Psalms by heart, the Ten Commandments, the Lord's Prayer, the Beatitudes, the Great Commission, Assurance.",
        steps: [
          "Open Ready-made sets on the Memory page and click Add beside a set. Its long passages are learned a part at a time.",
          "Each card keeps its set's name. The chips above the deck show one set at a time, and Practice what's due then practises only that set.",
          "A verse added while a set is showing goes into that set.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
      {
        id: "memory-listen",
        title: "Listen, and the calendar",
        what: "Hear the verses read aloud, and see which days you practised.",
        steps: [
          "Read aloud beside Practice what's due reads each due card aloud, its reference and then its words, in the card's own translation: for the car, a walk, or a child who cannot read yet.",
          "A card's own read-aloud button appears once its answer is showing, so it never gives the answer away. On a card that asks where a verse is, it is there from the start and reads only the words.",
          "The calendar shows a dot for each day in the last five weeks you practised either deck. Missed days are just days: there are no streaks.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
      {
        id: "memory-practice",
        title: "Practice",
        what: "Three practice modes, graded by you, feed the spacing.",
        steps: [
          "Click Practice what's due, or Practice on one card. The Memory item in the sidebar shows how many are due today.",
          "First letter shows only the first letter of each word; Blank word hides random words; Type it has you type the verse and checks it word for word. Change the mode any time from the card's row.",
          "Press [Space] to reveal, [Enter] to check what you typed ([Shift]+[Enter] adds a line), and [1] to [4] to grade: Again, Hard, Good, Easy. [Backspace] goes back a card.",
          "Read in context opens the verse in the Bible.",
          "Add a doctrinal note under any card to keep its sense beside its words.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
      {
        id: "memory-catechism",
        title: "Catechism",
        what: "The Catechism tab memorizes answers from the Shorter, Larger or Heidelberg Catechism, or the Catechism for Young Children, with the same tools.",
        steps: [
          "Click the Catechism tab on the Memory page.",
          "Add a question by number; practice and grade it the same way. Read in context opens the question in the Confessions.",
          "Learn the proof texts too puts each question's first Scripture proof into your Scripture deck, linked to its question, so the verse and the answer it proves are learned together.",
        ],
        links: [{ label: "Memory", to: "/memory" }],
      },
    ],
  },
  {
    title: "Reading plans and the Harmony",
    entries: [
      {
        id: "plans-start",
        title: "Start a reading plan",
        what: "A plan lists readings by day; ticking a day records it, and Today shows the day's readings.",
        steps: [
          "Open Reading plans in the sidebar, open a plan, and click Start (or type start reading plan in the Go to box).",
          "Tick each day as you read; the next unread day is highlighted.",
          "Today's plan on the Today page shows the day's readings with checkboxes.",
        ],
        links: [{ label: "Reading plans", to: "/plans" }],
      },
      {
        id: "plans-bundled",
        title: "The plans that ship",
        what: "Six plans come with the app; each says where its order comes from.",
        steps: [
          "M'Cheyne's Reading Plan: Robert Murray M'Cheyne's 1842 calendar, four readings a day; the Old Testament once and the New Testament and Psalms twice in a year.",
          "Chronological in a Year: the Bible in the order the events happened, in George Townsend's arrangement (Old Testament 1821, New Testament 1826, on John Lightfoot's chronicle); the day boundaries are the app's own division of his sections into 365 days.",
          "Canonical (Straight Through): Genesis to Revelation over a year, evenly divided.",
          "90-Day Bible: the same order in three months.",
          "Psalms and Wisdom: a psalm a day with Job, Proverbs, Ecclesiastes, and the Song of Solomon alongside, 150 days.",
          "Family Worship: The First Four Weeks: 28 short readings, creation to the new creation, chosen by the app for reading aloud with children. Family worship starts on it; it can be read on its own like any plan.",
        ],
        links: [{ label: "Reading plans", to: "/plans" }],
      },
      {
        id: "plans-catchup",
        title: "Catch up when you fall behind",
        what: "When the calendar has run ahead of your ticks, the plan offers three ways to catch up, each with Undo.",
        steps: [
          "The plan page and the Today page say You're N days behind.",
          "Shift my schedule moves the plan so today becomes the next unread day and nothing is skipped.",
          "Spread over 7 days keeps your dates but re-spaces the missed readings across the coming week.",
          "Skip to today marks the missed days as read (confirmed first).",
        ],
        links: [{ label: "Reading plans", to: "/plans" }],
      },
      {
        id: "plans-build",
        title: "Build your own plan",
        what: "A custom plan divides books evenly over a length, or takes one line per day.",
        steps: [
          "Click New plan on the Reading plans page.",
          "A book in N days picks books (or a testament) and a length and divides the chapters evenly.",
          "From a list takes one line per day: a book, a chapter, a range like Psalms 1-5, verses like John 3:16-21, or several readings separated by semicolons.",
          "Choose the days of the week you read on; the plan's dates skip the others.",
          "Your plans sit beside the built-in ones with a Custom mark, and can be edited, exported, or deleted from their page.",
        ],
        links: [{ label: "Reading plans", to: "/plans" }],
      },
      {
        id: "quotations-page",
        title: "The Quotations page",
        what: "A ring of the books of the Bible, with a ribbon between each two where the New Testament book quotes the Old.",
        steps: [
          "Open Quotations in the sidebar. The wider a ribbon, the more quotations it stands for.",
          "Allusions, at the head of the page, draws the ring for the places where the New Testament takes up the Old's words without quoting them. Choose Revelation there.",
          "Click a book, on the ring or in the list beside it, to light its ribbons and list every quotation, the Old Testament passage beside the verse that quotes it.",
          "Click a ribbon, or a second book in the list, for the quotations between those two alone.",
          "Compare the Septuagint, under a quotation that follows it, sets its Greek beside the New Testament's and marks the words they have alike, with Brenton's English beneath. The menu there changes the Greek edition.",
          "Click a passage to open it. All books, or the same book again, brings back the whole ring.",
        ],
        links: [{ label: "Quotations", to: "/quotations" }],
      },
      {
        id: "harmony",
        title: "Harmony of the Gospels",
        what: "The events of Christ's life in order, with the parallel Gospel accounts side by side.",
        steps: [
          "Open Harmony in the sidebar and click Compare on an event to see its parallel accounts.",
          "The picker at the top right switches between the two harmonies that ship: a four-column chronological harmony of 136 events, and A. T. Robertson's (1922) of 185 events in fourteen periods with place and date under most events. Your choice is remembered.",
          "Events Robertson footnoted show a Note button; the Explanatory notes tab holds his fourteen discussions of the hard cases (the genealogies, the date of the Nativity, the hour of the crucifixion).",
        ],
        links: [{ label: "Harmony", to: "/harmony" }],
      },
    ],
  },
  {
    title: "Sermons",
    entries: [
      {
        id: "sermon-write",
        title: "Write the manuscript",
        what: "A sermon is a document whose points are its outline.",
        steps: [
          "Open Sermons in the sidebar and click New sermon (or type new sermon in the Go to box).",
          "Press [Ctrl]+[Alt]+[1] to make a line a point and [Ctrl]+[Alt]+[2] a sub-point. The toolbar adds quotations, a rule, and underline ([Ctrl]+[U]) alongside bold and italic.",
          "An empty manuscript offers Start from…: Expository, Textual, Topical, Evangelistic, Funeral, Wedding, Bible study, Three points (explanation, illustration, and application under each), Me · We · God · You · We, Verse by verse, Defender's outline, and Children and youth. Edit the templates under Settings → Reading → Sermon templates; if you had changed yours before the newer ones shipped, a button there adds the ones you don't have.",
        ],
        links: [
          { label: "Sermons", to: "/sermons" },
          { label: "Settings → Reading", to: "/settings?section=preferences" },
        ],
      },
      {
        id: "sermon-blocks",
        title: "Typed blocks",
        what: "Part of a point can be set apart as its explanation, illustration, application, a transition, or a kind you name, each with its own color.",
        steps: [
          "Select the paragraphs and press [Ctrl]+[Alt]+[3], or choose a kind from the toolbar's Block button. Press [Ctrl]+[Alt]+[3] again inside a block to step it to the next kind.",
          "The chip at the top of a block changes its kind; a Custom block takes its own name. Back to plain text on the Block button undoes it.",
          "The colors carry into preaching mode, print, and the podium file, so the application for a point can be found at a glance.",
        ],
      },
      {
        id: "sermon-reorder",
        title: "Rearrange the points",
        what: "A point moves with its sub-points and everything under it, in the manuscript itself.",
        steps: [
          "Drag a row in the side panel's Outline tab above or below another; a line shows where it will land. The arrows on a row step it up or down.",
          "In the manuscript, [Alt]+[Shift]+[↑] and [Alt]+[Shift]+[↓] move the point the cursor is in.",
          "A point dropped on a sub-point lands beside that sub-point's point, so it never splits one. [Ctrl]+[Z] undoes a move in one step.",
        ],
      },
      {
        id: "sermon-passages",
        title: "Passages are live, not pasted",
        what: "A passage block holds a reference and renders its words in the sermon's translation every time.",
        steps: [
          "Press [Ctrl]+[Shift]+[P] (or the book button) and type a reference.",
          "A new sermon's translation is Reader's, which follows the Bible pane; pin one in the sermon's header, and every passage in the manuscript rewrites at once. A block's menu can pin that block alone to another translation for a comparison.",
          "Red letters, footnotes, and hover previews work inside a block.",
        ],
        links: [{ label: "Sermons", to: "/sermons" }],
      },
      {
        id: "sermon-send",
        title: "Send the study into the sermon",
        what: "Everywhere you read there is a microphone button that drops what you are reading into the open sermon.",
        steps: [
          "Click the microphone on a verse, a commentary entry, a confession section, a cross reference, a Strong's or dictionary entry, an encyclopedia article, or a selection in a book.",
          "Scripture arrives as a live passage block; everything else as a citation with its source line.",
          "Open source on a citation reopens that entry in a pane beside the manuscript. The side panel's Sources tab is the sermon's bibliography.",
        ],
      },
      {
        id: "sermon-leads",
        title: "The manuscript drives the panes beside it",
        what: "A sermon pane in a link group turns the Bible and study panes to the passage under the cursor.",
        steps: [
          "Give the sermon pane a link group with the letter in its header.",
          "The Bible, commentary, and cross references beside it follow the passage under your cursor; a verse clicked there never moves the manuscript.",
          "Follow the cursor in the footer turns it off. The Sermon prep workspace sets this up.",
        ],
        links: [{ label: "Open the Workspaces menu", press: "workspaces" }],
      },
      {
        id: "sermon-prep",
        title: "The prep track",
        what: "Six stages across the top of every sermon move themselves as the evidence appears.",
        steps: [
          "Text, Study, Outline, Manuscript, Rehearsed, Preached: a text set, two sources sent, two points written, the words reaching 60% of your target, a rehearsal timed, a preaching logged.",
          "A line under the track says what the next stage is waiting for.",
          "Click a stage to set it by hand, including backwards; that sticks until something new happens.",
          "To put a sermon away, tick Archived in its details. The Stage filter on the Sermons page finds it again.",
        ],
      },
      {
        id: "sermon-rehearse",
        title: "Rehearse",
        what: "A rehearsal runs the clock beside the manuscript and logs the run.",
        steps: [
          "Click Rehearse. When you finish, log the run with its minutes, word count, and a note.",
          "Rehearse aloud reads the manuscript section by section with the clock going.",
          "Every logged run feeds the speaking rate the app quotes your minutes at: from two timed runs on, it uses your words a minute over the last ten. Settings → Reading → Speaking rate shows what it measured.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "sermon-preach",
        title: "Preaching mode",
        what: "Preach hides everything but the manuscript at a pulpit size, paged at its points.",
        steps: [
          "Click Preach (or type preach in the Go to box).",
          "[Space], PageDown, or [→] advance; [←] goes back; the screen's left and right thirds are tap zones. [Home] goes to the first section and End to the last.",
          "Press [T] to start or pause the clock. The bar shows time elapsed and left against your target, the point you are in, and the one coming.",
          "[Ctrl]+[=] and [Ctrl]+[-] change the pulpit size, which is remembered.",
          "Press [Esc] to leave (confirmed while the clock is running) and log the run.",
        ],
      },
      {
        id: "sermon-slides",
        title: "Slides, without building any",
        what: "Slides are generated from the manuscript: a title slide, one per point with sub-points as bullets, one per passage, one per short quotation or illustration, and one for any words you mark.",
        steps: [
          "Select a line and press [Ctrl]+[Shift]+[L] (or the screen button in the toolbar) to give it a slide of its own, where it falls in the sermon.",
          "Open the side panel's Slides tab to preview them and start from any slide.",
          "Present the slides shows them full screen on a dark ground: [→] and [Space] advance, [←] goes back, [Home] and End jump to the ends, [Esc] leaves.",
          "Export slides as .pptx writes the same deck for PowerPoint.",
        ],
      },
      {
        id: "sermon-handout",
        title: "Blanks for the handout",
        what: "A word or phrase can be marked as a blank that prints as a rule on the fill-in handout.",
        steps: ["Select the words and press [Ctrl]+[Shift]+[B]. They get a dotted underline in the manuscript.", "Print & export → the fill-in handout prints the blanks, with or without the answer key."],
      },
      {
        id: "sermon-after",
        title: "After the sermon",
        what: "Marking a sermon preached writes down the date, the church, and the time it took, and opens a reflection box.",
        steps: [
          "Click Mark as preached. The prep track moves to Preached.",
          "The History list holds every rehearsal and preaching with its minutes; the Reflection box under it waits for what landed, what to cut, and what to say next time. The reflection is searchable with the rest of the sermon.",
          "The My study pane and the Bible's Related row list the sermons preached from a chapter; a highlight on a verse you later preached from is marked in a sermon on the Highlights page.",
        ],
      },
      {
        id: "sermon-series",
        title: "A series, and a reading plan for the congregation",
        what: "A series keeps a preaching calendar and can turn its texts into a reading plan.",
        steps: [
          "In the Series section at the foot of the Sermons page, add a series and its sermons in order with their texts and dates.",
          "Click Make a reading plan: one reading the day before each sermon, or the text spread over the six days before it, named after the series and dated from the first sermon.",
          "The plan then behaves like any other: it shows on Today, can be started, caught up, and exported. Rebuilding it replaces its days and keeps the ticks that still fit.",
          "Click Memory verses for a verse a week to go with the series: each starts as the sermon's text (or its first verse), and you can change any. Add them to my Memory deck puts them in a set named for the series; Print cards for the congregation prints a sheet of cards, one per Sunday, to cut apart and hand out.",
        ],
        links: [{ label: "Sermons", to: "/sermons" }],
      },
      {
        id: "sermon-print",
        title: "Print, hand out, export",
        what: "The Print & export menu prints the manuscript, the outline, or the handout, and exports Markdown.",
        steps: [
          "Click Print & export on a sermon.",
          "Choose the manuscript, the outline, or the fill-in handout with or without the answer key; every passage's words are printed, not only the references.",
          "Export as Markdown writes the whole sermon to a file. Printing to PDF is the print dialog's own choice.",
          "Podium file for a phone or tablet writes the manuscript as one web page with every passage in it: a tap on either side or a swipe turns the page, the clock runs against your target, and the text size is yours. It opens in any browser without the internet, so email, AirDrop, or copy it to the device.",
        ],
      },
      {
        id: "illustrations",
        title: "Illustrations",
        what: "Stories and quotations kept apart from any one sermon, with the source each came from and where it has been used.",
        steps: [
          "Click Save as illustration beside any selection, or add one on the Illustrations page.",
          "In a manuscript, click the bulb in the toolbar to insert one as a citation; the use is recorded, and you are warned when a story has already been told in this series.",
        ],
        links: [{ label: "Illustrations", to: "/illustrations" }],
      },
      {
        id: "sermon-ideas",
        title: "Sermon ideas",
        what: "A thought caught before there is a sermon for it waits in an inbox until you put it in one.",
        steps: [
          "Press [Ctrl]+[Alt]+[I] anywhere (or type idea in the Go to box), write it, and add a passage if it has one. A selection in the Bible can start one from its verses.",
          "The Ideas tab beside every manuscript lists the inbox: drag an idea into the text, or put it at the cursor, and it is filed in that sermon.",
          "The Sermons page lists the inbox too, where an idea can start a sermon of its own, with its passage as the text.",
        ],
        links: [{ label: "Sermons", to: "/sermons" }],
      },
    ],
  },
  {
    title: "Settings",
    entries: [
      {
        id: "settings-reading",
        title: "Settings → Reading",
        what: "Every reading preference on one page, by its label.",
        steps: [
          "Reading: Open on (Bible or Today), Theme, Accent color, Text size, Line spacing, Font, and a Preview.",
          "Accessibility: Reduce motion.",
          "Bible text: Paragraph mode, Show verse numbers, Words of Jesus in red, Show highlights, Show note markers, Show original words and parsing in interlinear view, Highlight colors, When copying verses, Note templates, Speaking rate, Sermon templates.",
        ],
        links: [{ label: "Settings → Reading", to: "/settings?section=preferences" }],
      },
      {
        id: "settings-backups",
        title: "Back up your data",
        what: "Everything you write lives in one file on this device; backups copy it.",
        steps: [
          "Open Settings → Data & backups. Back up now takes a snapshot; Export and Import move the whole database as a file; Check integrity verifies it.",
          "Tick Back up automatically every N days: a few seconds after the app opens, if the newest backup is older than that, one is taken quietly and a toast says so. Ten are kept.",
          `Also copy backups to a folder synced by ${onWindows ? "OneDrive" : "Nextcloud"} or Dropbox: click Choose folder.`,
          "Recent backups lists each snapshot with Restore.",
          "With automatic backups off, a reminder appears once a month when your newest backup is more than thirty days old.",
        ],
        links: [{ label: "Settings → Data & backups", to: "/settings?section=backups" }],
      },
      {
        id: "settings-stats",
        title: "See your study stats",
        what: "Counts of what you have read, written, prayed, and memorized.",
        steps: ["Open Settings → Data & backups → Stats.", "Notes and highlights by book, a heatmap of the days you read over the past year (darker squares mean more chapters), and totals: chapters read, prayers logged, verses and catechism answers memorized, sermons preached this year, words written."],
        links: [{ label: "Settings → Data & backups", to: "/settings?section=backups" }],
      },
      {
        id: "settings-library",
        title: "Translations and commentaries",
        what: "Bible translations and commentaries can be added from XML files.",
        steps: ["Open Settings → Library and click Add file. Zefania XML is a Bible; ThML is a commentary; the format is detected.", "Each translation lists its verse count; a copyrighted one you imported is marked as yours.", "Click Rescan import folders after copying files into the imports folder by hand."],
        links: [{ label: "Settings → Library", to: "/settings?section=library" }],
      },
      {
        id: "settings-about",
        title: "Version, updates, and licences",
        what: "The About page names the version, checks for a newer one when asked, and lists the sources and licences of everything bundled.",
        steps: [
          "Open Settings → About. The version is shown at the top.",
          "Click Check for updates. The app asks GitHub for the latest version number and nothing else; nothing runs on its own and nothing installs itself. If a newer version exists, Open download page takes you to it in your browser.",
          "Sources and licences lists each bundled work and its terms.",
          "The app makes no other network request of its own accord.",
        ],
        links: [{ label: "Settings → About", to: "/settings?section=about" }],
      },
      {
        id: "tour",
        title: "Take the tour again",
        what: "The first launch asks for three things, done in the Bible itself: pick a verse by its number, open a commentary on it, and write a note. It waits for each and never takes over the keyboard, so nothing you do is in its way. The app opens on Today, so the tour opens the Bible in that pane first.",
        steps: ["Click Show the tour again at the top of this page (Help, at the foot of the sidebar).", "Do each thing it asks, or click Skip this step. Skip tour ends it."],
        links: [{ label: "Start the tour", tour: true }],
      },
    ],
  },
];

/** The text of an entry, for the search box and the tests. */
export function entryText(entry: TutorialEntry): string {
  return [entry.title, entry.what, ...entry.steps].join("\n");
}

/** What differs on the web: entries about things it does not have are left
 * out, and a few are told differently. The book library's shelves come with
 * phase 7 of the web plan; their entries return then. */
const NOT_ON_THE_WEB = new Set([
  "translations",
  "settings-library",
  "resources-media",
  "sermon-print",
  "sermon-handout",
  "sermon-slides",
]);

const ON_THE_WEB: Record<string, Partial<TutorialEntry>> = {
  "resources-add": {
    title: "Add a book",
    what: "Books holds your own EPUB books and PDFs, beside the books on your shelves.",
    steps: [
      "Open Books in the sidebar and click Add a book, then choose one or more EPUB or PDF files.",
      "The title and author are read from the file when it is added: an EPUB's metadata or a PDF's document properties. The file name is the fallback.",
      "Books are indexed as they are added, so search can look inside them.",
      "The books stay in this browser, on this device. Settings → Data & backups does not export them, so keep the originals.",
    ],
  },
  "book-library": {
    title: "The book library: shelves to add",
    what: "The library comes as shelves: Puritan and Reformed works, the Church Fathers, ancient literature (Josephus, Philo, 1 Enoch, the Roman historians), and the nineteenth century (Schaff, Edersheim). Add any or all.",
    steps: [
      "Open Settings → Library shelves and press Add on each shelf you want. Nothing is downloaded up front: a shelf's catalogue and search index are read as you use them, and a book when you open it.",
      "Each shelf is listed with its size and can be removed on its own. Removing one leaves everything you wrote about its books.",
      "Shelf books show a Library badge in Books: read, search, tag, and link them like any other, though they cannot be removed one at a time.",
      "To keep a book for reading without the internet, open it and press Keep on this device.",
      "If a shelf is removed, books you had notes or tags on show Not installed; everything you wrote about them is kept, and comes back if you add it again.",
    ],
    links: [
      { label: "Settings → Library shelves", to: "/settings?section=books" },
      { label: "Books", to: "/resources" },
    ],
  },
  citations: {
    what: "Every book on the shelves you have added, and every book of your own, that cites the verse you are reading.",
    steps: [
      "A small book icon and number after a verse shows how many times your library cites it. Click it to list them.",
      "Or add the Cited in your library pane beside the text: it follows the passage, grouped by shelf, each with the words around the reference.",
      "Click a citation to open the book at that place, with the reference marked.",
      "Your own books are indexed once their text has been read, when you add them.",
    ],
    links: [],
  },
  "settings-backups": {
    what: "Everything you write lives in this browser, on this device, and nowhere else; exporting copies it to a file.",
    steps: [
      "Open Settings → Data & backups. Export downloads all your study data as one file; Import replaces it with a file you exported before; Check integrity verifies it.",
      "Keep exports somewhere safe, such as a cloud folder you trust: if the browser's data is cleared, the export is the only copy.",
      "A reminder appears when you have study data and have not exported in thirty days.",
      "Added to the home screen (or installed), the browser is far less likely to clear Sojourner's data than from a tab you open now and then.",
      "To read without the internet, press Make available offline under Use without the internet: the books (about 870 MB) download once, with progress, and can be paused, resumed or removed. Until then, what you have read is kept, and the rest is read online.",
    ],
  },
};

export const TUTORIAL: TutorialCategory[] = onWeb
  ? DESKTOP_TUTORIAL.map((c) => ({
      ...c,
      entries: c.entries.filter((e) => !NOT_ON_THE_WEB.has(e.id)).map((e) => ({ ...e, ...ON_THE_WEB[e.id] })),
    }))
  : DESKTOP_TUTORIAL;
