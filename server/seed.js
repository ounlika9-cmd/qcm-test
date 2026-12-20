import { getDb } from './db.js';
import { MEDICINE_EXTRA_EXAMS } from './seeds/medicine.js';
import { LAW_EXTRA_EXAMS } from './seeds/law.js';
import { PUBLIC_ADMIN_EXTRA_EXAMS } from './seeds/public-admin.js';
import { ACCOUNTING_EXTRA_EXAMS } from './seeds/accounting.js';
import { BANKING_EXTRA_EXAMS } from './seeds/banking.js';
import { MANAGEMENT_EXTRA_EXAMS } from './seeds/management.js';
import { BACII_EXTRA_EXAMS } from './seeds/bacii.js';
import { GENERAL_KNOWLEDGE_EXTRA_EXAMS } from './seeds/general-knowledge.js';

const EXTRA_EXAMS_BY_SLUG = {
  medicine: MEDICINE_EXTRA_EXAMS,
  law: LAW_EXTRA_EXAMS,
  'public-admin': PUBLIC_ADMIN_EXTRA_EXAMS,
  accounting: ACCOUNTING_EXTRA_EXAMS,
  'banking-finance': BANKING_EXTRA_EXAMS,
  management: MANAGEMENT_EXTRA_EXAMS,
  bacii: BACII_EXTRA_EXAMS,
  'general-knowledge': GENERAL_KNOWLEDGE_EXTRA_EXAMS,
};

const SEED_VERSION = 'v2_800';

const SEED_MAJORS = [
  {
    slug: 'medicine',
    nameKm: 'ជំនាញពេទ្យ និងសុខាភិបាល',
    nameEn: 'Medicine & Health Sciences',
    description: 'វិញ្ញាសារកាយវិភាគវិទ្យា សរីរវិទ្យា ឱសថវិទ្យា និងគ្លីនិកសម្រាប់និស្សិតពេទ្យ និងគិលានុបដ្ឋាក',
    icon: 'Stethoscope',
    color: 'rose',
    exams: [
      {
        title: 'កាយវិភាគវិទ្យា និងសរីរវិទ្យាទូទៅ (ភាគ ១)',
        description: 'សំណួរ QCM មូលដ្ឋានគ្រឹះអំពីប្រព័ន្ធរបត់ឈាម ផ្លូវដង្ហើម និងប្រព័ន្ធប្រសាទ',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'តើបេះដូងមនុស្សមានថតសរុបចំនួនប៉ុន្មាន?',
            options: ['២ ថត', '៣ ថត', '៤ ថត', '៥ ថត'],
            correctIndex: 2,
            explanation: 'បេះដូងមនុស្សមាន ៤ ថត គឺថតលើឆ្វេង ថតលើស្តាំ ថតក្រោមឆ្វេង និងថតក្រោមស្តាំ។',
          },
          {
            questionText: 'តើកោសិកាឈាមប្រភេទណាដែលមានតួនាទីសំខាន់ក្នុងការដឹកជញ្ជូនអុកស៊ីសែនពីសួតទៅកាន់កោសិកា?',
            options: ['កោសិកាឈាមស (Leukocytes)', 'កោសិកាឈាមក្រហម (Erythrocytes)', 'ផ្លាកែត (Platelets)', 'ប្លាស្មា (Plasma)'],
            correctIndex: 1,
            explanation: 'កោសិកាឈាមក្រហមមានផ្ទុកអេម៉ូក្លូប៊ីន (Hemoglobin) ដែលភ្ជាប់ និងដឹកជញ្ជូនអុកស៊ីសែន។',
          },
          {
            questionText: 'តើអ័រម៉ូនអាំងស៊ុយលីន (Insulin) ត្រូវបានផលិតដោយសរីរាង្គណា?',
            options: ['ថ្លើម', 'តម្រងនោម', 'លំពែង (Pancreas)', 'ក្រពេញទីរ៉ូអ៊ីត'],
            correctIndex: 2,
            explanation: 'អាំងស៊ុយលីនត្រូវបានផលិតដោយកោសិកា Beta នៃកោះ Langerhans ក្នុងលំពែង ដើម្បីគ្រប់គ្រងកម្រិតជាតិស្ករក្នុងឈាម។',
          },
          {
            questionText: 'តើសម្ពាធឈាមធម្មតារបស់មនុស្សពេញវ័យស្ថិតនៅកម្រិតប្រហែលប៉ុន្មាន?',
            options: ['120/80 mmHg', '160/100 mmHg', '80/50 mmHg', '190/110 mmHg'],
            correctIndex: 0,
            explanation: 'សម្ពាធឈាមធម្មតាសម្រាប់មនុស្សពេញវ័យគឺក្រោម 120/80 mmHg។',
          },
          {
            questionText: 'តើវីតាមីនណាដែលសំខាន់បំផុតសម្រាប់ដំណើរការកកឈាម?',
            options: ['វីតាមីន A', 'វីតាមីន C', 'វីតាមីន D', 'វីតាមីន K'],
            correctIndex: 3,
            explanation: 'វីតាមីន K មានតួនាទីសំខាន់ក្នុងការសំយោគកត្តាកកឈាមនៅក្នុងថ្លើម។',
          },
          {
            questionText: 'តើអង្គភាពមូលដ្ឋាននៃការច្រោះឈាមក្នុងតម្រងនោមមានឈ្មោះថាអ្វី?',
            options: ['ណឺរ៉ូន (Neuron)', 'ណេហ្វ្រុង (Nephron)', 'អាល់វ៉េអូល (Alveoli)', 'ស៊ីណាប់ (Synapse)'],
            correctIndex: 1,
            explanation: 'ណេហ្វ្រុង (Nephron) ជាឯកតាដំណើរការមូលដ្ឋានរបស់តម្រងនោមក្នុងការច្រោះឈាម និងបង្កើតទឹកនោម។',
          },
        ],
      },
      {
        title: 'ឱសថវិទ្យា និងការថែទាំសុខភាពបឋម',
        description: 'ការប្រើប្រាស់ថ្នាំសង្គ្រោះបឋម អង់ទីប៊ីយ៉ូទិក និងការបង្ការជំងឺឆ្លង',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 10,
        questions: [
          {
            questionText: 'តើថ្នាំ Paracetamol ត្រូវបានប្រើប្រាស់ជាចម្បងសម្រាប់ព្យាបាលអាការៈអ្វី?',
            options: ['សម្លាប់បាក់តេរី', 'បញ្ចុះកម្តៅ និងបំបាត់ការឈឺចាប់', 'បញ្ចុះជាតិស្ករក្នុងឈាម', 'ព្យាបាលជំងឺផ្សិត'],
            correctIndex: 1,
            explanation: 'Paracetamol (Acetaminophen) ជាថ្នាំបំបាត់ការឈឺចាប់កម្រិតស្រាលទៅមធ្យម និងបញ្ចុះកម្តៅ។',
          },
          {
            questionText: 'ហេតុអ្វីបានជាគ្រូពេទ្យណែនាំឱ្យលេបថ្នាំអង់ទីប៊ីយ៉ូទិក (Antibiotics) ឱ្យគ្រប់ចំនួនថ្ងៃតាមវេជ្ជបញ្ជា?',
            options: [
              'ដើម្បីឱ្យថ្នាំអស់ពីប្រអប់',
              'ដើម្បីការពារការស៊ាំថ្នាំរបស់បាក់តេរី (Antibiotic Resistance)',
              'ដើម្បីជួយឱ្យឆាប់ឃ្លានបាយ',
              'ដើម្បីបង្កើនសម្ពាធឈាម',
            ],
            correctIndex: 1,
            explanation: 'ការឈប់លេបអង់ទីប៊ីយ៉ូទិកមុនកំណត់អាចឱ្យបាក់តេរីដែលនៅសេសសល់វិវត្តទៅជាស៊ាំនឹងថ្នាំ។',
          },
          {
            questionText: 'តើសូលុយស្យុងអូរ៉ាលីត (ORS) ត្រូវបានប្រើប្រាស់សម្រាប់ករណីណា?',
            options: ['បំពេញជាតិទឹក និងអំបិលរ៉ែពេលរាករូស', 'ព្យាបាលជំងឺលើសឈាម', 'បំបាត់ក្អកស្ងួត', 'ព្យាបាលអាលែកហ្ស៊ីស្បែក'],
            correctIndex: 0,
            explanation: 'ORS (Oral Rehydration Salts) ជួយបំពេញជាតិទឹក និងអេឡិចត្រូលីតយ៉ាងមានប្រសិទ្ធភាពពេលអ្នកជំងឺរាក។',
          },
          {
            questionText: 'តើជំងឺគ្រុនឈាម (Dengue) ចម្លងតាមរយៈមូសប្រភេទណា?',
            options: ['មូសដែកគោល (Anopheles)', 'មូសខ្លា (Aedes aegypti)', 'មូសគុយឡិច (Culex)', 'មូសព្រៃទូទៅ'],
            correctIndex: 1,
            explanation: 'វីរុសគ្រុនឈាមត្រូវបានចម្លងជាចម្បងតាមរយៈការខាំរបស់មូសខ្លា (Aedes aegypti) ដែលច្រើនខាំនៅពេលថ្ងៃ។',
          },
          {
            questionText: 'តើការចាក់ថ្នាំបង្ការ (វ៉ាក់សាំង) មានគោលបំណងអ្វី?',
            options: [
              'សម្លាប់មេរោគភ្លាមៗពេលឈឺធ្ងន់',
              'ភ្ញោចប្រព័ន្ធភាពស៊ាំឱ្យបង្កើតអង្គបដិបក្ខការពារជំងឺ',
              'ជំនួសអាហារបំប៉នប្រចាំថ្ងៃ',
              'បន្ថយកម្តៅក្នុងរាងកាយ',
            ],
            correctIndex: 1,
            explanation: 'វ៉ាក់សាំងជួយបង្ហាត់ប្រព័ន្ធភាពស៊ាំឱ្យស្គាល់ និងបង្កើតអង្គបដិបក្ខទុកប្រយុទ្ធប្រឆាំងមេរោគ។',
          },
        ],
      },
    ],
  },
  {
    slug: 'law',
    nameKm: 'ជំនាញច្បាប់',
    nameEn: 'Law & Legal Studies',
    description: 'វិញ្ញាសារនីតិរដ្ឋធម្មនុញ្ញ នីតិរដ្ឋប្បវេណី នីតិព្រហ្មទណ្ឌ និងនីតិពាណិជ្ជកម្មកម្ពុជា',
    icon: 'Scale',
    color: 'indigo',
    exams: [
      {
        title: 'នីតិរដ្ឋធម្មនុញ្ញ និងនីតិរដ្ឋប្បវេណីកម្ពុជា',
        description: 'មូលដ្ឋានគ្រឹះច្បាប់កំពូលនៃព្រះរាជាណាចក្រកម្ពុជា និងគោលការណ៍កិច្ចសន្យា',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'តើរដ្ឋធម្មនុញ្ញនៃព្រះរាជាណាចក្រកម្ពុជាបច្ចុប្បន្នត្រូវបានប្រកាសឱ្យប្រើនៅថ្ងៃខែឆ្នាំណា?',
            options: ['ថ្ងៃទី ២៣ ខែតុលា ឆ្នាំ ១៩៩១', 'ថ្ងៃទី ២៤ ខែកញ្ញា ឆ្នាំ ១៩៩៣', 'ថ្ងៃទី ០៩ ខែវិច្ឆិកា ឆ្នាំ ១៩៥៣', 'ថ្ងៃទី ០៧ ខែមករា ឆ្នាំ ១៩៧៩'],
            correctIndex: 1,
            explanation: 'រដ្ឋធម្មនុញ្ញនៃព្រះរាជាណាចក្រកម្ពុជាត្រូវបានប្រកាសឱ្យប្រើជាផ្លូវការនៅថ្ងៃទី ២៤ ខែកញ្ញា ឆ្នាំ ១៩៩៣។',
          },
          {
            questionText: 'តាមរដ្ឋធម្មនុញ្ញកម្ពុជា តើអំណាចរដ្ឋត្រូវបានបែងចែកជាប៉ុន្មានអំណាចដាច់ដោយឡែកពីគ្នា?',
            options: ['២ អំណាច', '៣ អំណាច (នីតិប្បញ្ញត្តិ នីតិប្រតិបត្តិ តុលាការ)', '៤ អំណាច', '៥ អំណាច'],
            correctIndex: 1,
            explanation: 'មាត្រា ៥១ ថ្មី ចែងថា អំណាចត្រូវបែងចែកដាច់ពីគ្នារវាងអំណាចនីតិប្បញ្ញត្តិ អំណាចនីតិប្រតិបត្តិ និងអំណាចតុលាការ។',
          },
          {
            questionText: 'តាមក្រមរដ្ឋប្បវេណីកម្ពុជា តើនីតិជនភាព (អាយុពេញវ័យតាមច្បាប់) ចាប់ផ្តើមពីអាយុប៉ុន្មានឆ្នាំ?',
            options: ['១៦ ឆ្នាំ', '១៨ ឆ្នាំ', '២០ ឆ្នាំ', '២១ ឆ្នាំ'],
            correctIndex: 1,
            explanation: 'មាត្រា ១៧ នៃក្រមរដ្ឋប្បវេណីកម្ពុជាកំណត់ថា នីតិជនភាពត្រូវបានកំណត់នៅអាយុ ១៨ ឆ្នាំ។',
          },
          {
            questionText: 'តើអាណត្តិរបស់រដ្ឋសភានៃព្រះរាជាណាចក្រកម្ពុជាមានរយៈពេលប៉ុន្មានឆ្នាំ?',
            options: ['៤ ឆ្នាំ', '៥ ឆ្នាំ', '៦ ឆ្នាំ', '៧ ឆ្នាំ'],
            correctIndex: 1,
            explanation: 'រដ្ឋសភាមានអាណត្តិ ៥ ឆ្នាំ ហើយត្រូវផុតកំណត់នៅពេលដែលរដ្ឋសភាថ្មីចូលកាន់តំណែង។',
          },
          {
            questionText: 'តើគោលការណ៍ «សន្មតថាគ្មានទោស» (Presumption of Innocence) មានន័យដូចម្តេច?',
            options: [
              'ជនសង្ស័យត្រូវជាប់ពន្ធនាគារជាមុនសិន',
              'ជនណាក៏ដោយត្រូវចាត់ទុកថាគ្មានទោសដរាបណាតុលាការមិនទាន់កាត់ទោសជាស្ថាពរ',
              'ជនល្មើសអាចរួចខ្លួនដោយស្វ័យប្រវត្តិ',
              'មានតែមេធាវីទេដែលអាចកាត់ក្តីបាន',
            ],
            correctIndex: 1,
            explanation: 'មាត្រា ៣៨ នៃរដ្ឋធម្មនុញ្ញធានាថា ជនជាប់ចោទណាក៏ដោយត្រូវទុកជាមនុស្សឥតទោស ដរាបណាតុលាការមិនទាន់កាត់ទោសជាស្ថាពរ។',
          },
          {
            questionText: 'តើតុលាការកំពូលនៃព្រះរាជាណាចក្រកម្ពុជាស្ថិតនៅថ្នាក់ណានៃប្រព័ន្ធតុលាការ?',
            options: ['ថ្នាក់ដំបូង', 'ថ្នាក់ឧទ្ធរណ៍', 'ថ្នាក់ខ្ពស់បំផុត (សារទុក្ខ)', 'ថ្នាក់រដ្ឋបាលខេត្ត'],
            correctIndex: 2,
            explanation: 'តុលាការកំពូលគឺជាសាលាជម្រះក្តីខ្ពស់បំផុតក្នុងប្រព័ន្ធតុលាការកម្ពុជា។',
          },
        ],
      },
    ],
  },
  {
    slug: 'public-admin',
    nameKm: 'រដ្ឋបាលសាធារណៈ',
    nameEn: 'Public Administration',
    description: 'វិញ្ញាសារត្រៀមប្រឡងក្របខ័ណ្ឌមន្ត្រីរាជការ នីតិរដ្ឋបាល និងវិមជ្ឈការ',
    icon: 'Landmark',
    color: 'blue',
    exams: [
      {
        title: 'គោលការណ៍រដ្ឋបាលសាធារណៈ និងមុខងារសាធារណៈ',
        description: 'វិញ្ញាសារត្រៀមប្រឡងមន្ត្រីរាជការស៊ីវិល និងការគ្រប់គ្រងរដ្ឋបាលថ្នាក់ក្រោមជាតិ',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'តើព្រះរាជាណាចក្រកម្ពុជាបច្ចុប្បន្នមានរាជធានី និងខេត្តសរុបចំនួនប៉ុន្មាន?',
            options: ['២៤ រាជធានី-ខេត្ត', '២៥ រាជធានី-ខេត្ត (រាជធានី ១ និងខេត្ត ២៤)', '២៦ រាជធានី-ខេត្ត', '២៣ រាជធានី-ខេត្ត'],
            correctIndex: 1,
            explanation: 'កម្ពុជាមានរាជធានីភ្នំពេញ ១ និងខេត្តចំនួន ២៤ សរុប ២៥ រាជធានី-ខេត្ត។',
          },
          {
            questionText: 'តើគោលនយោបាយ «វិមជ្ឈការ» (Decentralization) ក្នុងរដ្ឋបាលសាធារណៈមានន័យដូចម្តេច?',
            options: [
              'ប្រមូលផ្តុំអំណាចទាំងអស់នៅថ្នាក់កណ្តាល',
              'ផ្ទេរសិទ្ធិអំណាច មុខងារ និងធនធានទៅឱ្យក្រុមប្រឹក្សាជាប់ឆ្នោតថ្នាក់ក្រោមជាតិ',
              'លុបបំបាត់ស្ថាប័នថ្នាក់មូលដ្ឋាន',
              'ផ្ទេរសេវាសាធារណៈទាំងអស់ទៅក្រុមហ៊ុនឯកជន',
            ],
            correctIndex: 1,
            explanation: 'វិមជ្ឈការគឺការផ្ទេរអំណាច ភារកិច្ច និងធនធានពីរដ្ឋាភិបាលថ្នាក់ជាតិទៅឱ្យរដ្ឋបាលថ្នាក់ក្រោមជាតិដែលមានក្រុមប្រឹក្សាជាប់ឆ្នោត។',
          },
          {
            questionText: 'តើលិខិតរដ្ឋបាលប្រភេទណាដែលចេញដោយនាយករដ្ឋមន្ត្រី ដើម្បីអនុវត្តច្បាប់?',
            options: ['ព្រះរាជក្រម', 'អនុក្រឹត្យ', 'ប្រកាស', 'ដីកា'],
            correctIndex: 1,
            explanation: 'អនុក្រឹត្យគឺជាលិខិតបទដ្ឋានគតិយុត្តដែលចេញដោយនាយករដ្ឋមន្ត្រី តាមសំណើរបស់រដ្ឋមន្ត្រីពាក់ព័ន្ធ ឬគណៈរដ្ឋមន្ត្រី។',
          },
          {
            questionText: 'តើសេវាច្រកចេញចូលតែមួយ (OWSO) ត្រូវបានបង្កើតឡើងក្នុងគោលបំណងសំខាន់អ្វី?',
            options: [
              'បង្កើននីតិវិធីរដ្ឋបាលឱ្យកាន់តែស្មុគស្មាញ',
              'ផ្តល់សេវារដ្ឋបាលជូនប្រជាពលរដ្ឋប្រកបដោយតម្លាភាព ឆាប់រហ័ស និងនៅកន្លែងតែមួយ',
              'លក់ទំនិញរដ្ឋជូនសាធារណជន',
              'ជំនួសតួនាទីរបស់តុលាការ',
            ],
            correctIndex: 1,
            explanation: 'ការិយាល័យច្រកចេញចូលតែមួយជួយសម្រួលប្រជាពលរដ្ឋក្នុងការទទួលសេវារដ្ឋបាលជាច្រើនប្រភេទនៅកន្លែងតែមួយ មានតម្លៃ និងរយៈពេលច្បាស់លាស់។',
          },
          {
            questionText: 'តើអាណត្តិរបស់ក្រុមប្រឹក្សាឃុំ-សង្កាត់មានរយៈពេលប៉ុន្មានឆ្នាំ?',
            options: ['៣ ឆ្នាំ', '៤ ឆ្នាំ', '៥ ឆ្នាំ', '៦ ឆ្នាំ'],
            correctIndex: 2,
            explanation: 'ក្រុមប្រឹក្សាឃុំ-សង្កាត់ត្រូវបានបោះឆ្នោតជ្រើសរើសដោយផ្ទាល់ពីប្រជាពលរដ្ឋសម្រាប់អាណត្តិ ៥ ឆ្នាំ។',
          },
        ],
      },
    ],
  },
  {
    slug: 'accounting',
    nameKm: 'គណនេយ្យ',
    nameEn: 'Accounting',
    description: 'វិញ្ញាសារគណនេយ្យទូទៅ សមីការគណនេយ្យ របាយការណ៍ហិរញ្ញវត្ថុ និងពន្ធដារ',
    icon: 'Calculator',
    color: 'emerald',
    exams: [
      {
        title: 'គោលការណ៍គណនេយ្យទូទៅ និងរបាយការណ៍ហិរញ្ញវត្ថុ',
        description: 'សមីការគណនេយ្យ ការកត់ត្រាឥណពន្ធ-ឥណទាន (Debit/Credit) និងតារាងតុល្យការ',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'តើសមីការគណនេយ្យមូលដ្ឋាន (Accounting Equation) ត្រឹមត្រូវគឺមួយណា?',
            options: [
              'ទ្រព្យសកម្ម = បំណុល - មូលធន',
              'ទ្រព្យសកម្ម = បំណុល + មូលធន (Assets = Liabilities + Equity)',
              'បំណុល = ទ្រព្យសកម្ម + មូលធន',
              'ចំណូល = ទ្រព្យសកម្ម + ចំណាយ',
            ],
            correctIndex: 1,
            explanation: 'សមីការគ្រឹះនៃគណនេយ្យគឺ ទ្រព្យសកម្ម = បំណុល + មូលធនម្ចាស់ (Assets = Liabilities + Owner’s Equity)។',
          },
          {
            questionText: 'នៅពេលក្រុមហ៊ុនទិញសម្ភារៈការិយាល័យដោយបង់ជាសាច់ប្រាក់ភ្លាមៗ តើការកត់ត្រាគណនេយ្យត្រឹមត្រូវគឺអ្វី?',
            options: [
              'Debit សាច់ប្រាក់ / Credit សម្ភារៈការិយាល័យ',
              'Debit សម្ភារៈការិយាល័យ / Credit សាច់ប្រាក់',
              'Debit បំណុលត្រូវសង / Credit សាច់ប្រាក់',
              'Debit ចំណូល / Credit សាច់ប្រាក់',
            ],
            correctIndex: 1,
            explanation: 'សម្ភារៈការិយាល័យ (ទ្រព្យសកម្ម) កើនឡើងត្រូវកត់ត្រាខាង Debit ហើយសាច់ប្រាក់ (ទ្រព្យសកម្ម) ថយចុះត្រូវកត់ត្រាខាង Credit។',
          },
          {
            questionText: 'តើរបាយការណ៍ហិរញ្ញវត្ថុណាដែលបង្ហាញពីចំណូល ចំណាយ និងប្រាក់ចំណេញឬខាតក្នុងរយៈពេលមួយ?',
            options: [
              'តារាងតុល្យការ (Balance Sheet)',
              'របាយការណ៍លទ្ធផល (Income Statement)',
              'របាយការណ៍លំហូរសាច់ប្រាក់ (Cash Flow Statement)',
              'សៀវភៅធំទូទៅ (General Ledger)',
            ],
            correctIndex: 1,
            explanation: 'របាយការណ៍លទ្ធផល (Income Statement ឬ P&L) បង្ហាញអំពីចំណូលសរុប ដកចំណាយសរុប ដើម្បីរកប្រាក់ចំណេញសុទ្ធ។',
          },
          {
            questionText: 'តើអត្រាពន្ធលើតម្លៃបន្ថែម (VAT) ស្តង់ដារនៅប្រទេសកម្ពុជាមានអត្រាប៉ុន្មានភាគរយ?',
            options: ['៥%', '៧%', '១០%', '១៥%'],
            correctIndex: 2,
            explanation: 'អត្រាពន្ធលើតម្លៃបន្ថែម (VAT) ស្តង់ដារនៅព្រះរាជាណាចក្រកម្ពុជាគឺ ១០%។',
          },
          {
            questionText: 'តើ «រំលស់» (Depreciation) ត្រូវបានអនុវត្តចំពោះទ្រព្យសកម្មប្រភេទណា?',
            options: [
              'សាច់ប្រាក់ក្នុងដៃ',
              'ស្តុកទំនិញសម្រាប់លក់',
              'ទ្រព្យសកម្មអចិន្ត្រៃយ៍មានរូបរាង ដូចជា អគារ ម៉ាស៊ីន យានយន្ត (លើកលែងដី)',
              'បំណុលអតិថិជន',
            ],
            correctIndex: 2,
            explanation: 'រំលស់គឺជាការបែងចែកថ្លៃដើមនៃទ្រព្យសកម្មរយៈពេលវែងមានរូបរាងតាមអាយុកាលប្រើប្រាស់ (ដីមិនត្រូវបានគិតរំលស់ទេ)។',
          },
          {
            questionText: 'តើគណនីប្រភេទណាដែលមានសមតុល្យធម្មតា (Normal Balance) នៅខាងឥណទាន (Credit)?',
            options: ['សាច់ប្រាក់', 'ចំណាយប្រាក់ខែ', 'ចំណូលពីការលក់ (Revenue)', 'បរិក្ខារ'],
            correctIndex: 2,
            explanation: 'គណនីបំណុល មូលធន និងចំណូលមានសមតុល្យធម្មតានៅខាង Credit ចំណែកទ្រព្យសកម្ម និងចំណាយនៅខាង Debit។',
          },
        ],
      },
    ],
  },
  {
    slug: 'banking-finance',
    nameKm: 'ធនាគារ និងហិរញ្ញវត្ថុ',
    nameEn: 'Banking & Finance',
    description: 'វិញ្ញាសារប្រព័ន្ធធនាគារ ឥណទាន ការគ្រប់គ្រងហានិភ័យ និងទីផ្សារហិរញ្ញវត្ថុ',
    icon: 'Wallet',
    color: 'amber',
    exams: [
      {
        title: 'ប្រព័ន្ធធនាគារ ឥណទាន និងគោលនយោបាយរូបិយវត្ថុ',
        description: 'តួនាទីធនាគារជាតិ ការវាយតម្លៃឥណទាន 5Cs និងការគណនាការប្រាក់',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'តើស្ថាប័នណាជាធនាគារកណ្តាល និងជាអាជ្ញាធរត្រួតពិនិត្យធនាគារនៅកម្ពុជា?',
            options: [
              'ក្រសួងពាណិជ្ជកម្ម',
              'ធនាគារជាតិនៃកម្ពុជា (NBC)',
              'ផ្សារមូលបត្រកម្ពុជា (CSX)',
              'អគ្គនាយកដ្ឋានពន្ធដារ',
            ],
            correctIndex: 1,
            explanation: 'ធនាគារជាតិនៃកម្ពុជា (National Bank of Cambodia) ជាធនាគារកណ្តាលដែលដឹកនាំគោលនយោបាយរូបិយវត្ថុ និងត្រួតពិនិត្យគ្រឹះស្ថានធនាគារ។',
          },
          {
            questionText: 'ក្នុងការវាយតម្លៃឥណទានតាមគោលការណ៍ 5Cs តើពាក្យ «Collateral» សំដៅលើអ្វី?',
            options: ['ប្រវត្តិឥណទានអតិថិជន', 'សមត្ថភាពសងបំណុល', 'ទ្រព្យធានាបំណុល', 'ស្ថានភាពសេដ្ឋកិច្ចទូទៅ'],
            correctIndex: 2,
            explanation: '5Cs រួមមាន Character, Capacity, Capital, Collateral (ទ្រព្យធានាបំណុល), និង Conditions។',
          },
          {
            questionText: 'តើអតិផរណា (Inflation) មានន័យដូចម្តេច?',
            options: [
              'ការធ្លាក់ចុះជាបន្តបន្ទាប់នៃតម្លៃទំនិញទូទៅ',
              'ការកើនឡើងជាទូទៅនៃកម្រិតថ្លៃទំនិញ និងសេវា ដែលធ្វើឱ្យអំណាចទិញនៃលុយថយចុះ',
              'ការកើនឡើងនៃអត្រាការប្រាក់សន្សំ',
              'ការបង្កើនទុនបម្រុងមាសរបស់ធនាគារ',
            ],
            correctIndex: 1,
            explanation: 'អតិផរណាគឺជាការកើនឡើងនៃកម្រិតតម្លៃទំនិញ និងសេវាទូទៅក្នុងសេដ្ឋកិច្ចក្នុងរយៈពេលមួយ។',
          },
          {
            questionText: 'តើប្រព័ន្ធទូទាត់ «បាគង» (Bakong) ត្រូវបានអភិវឌ្ឍដោយស្ថាប័នណា?',
            options: ['ធនាគារជាតិនៃកម្ពុជា (NBC)', 'ធនាគារពិភពលោក', 'ក្រសួងប្រៃសណីយ៍', 'សមាគមធនាគារឯកជន'],
            correctIndex: 0,
            explanation: 'បាគង (Bakong) ជាប្រព័ន្ធទូទាត់ឌីជីថល និងផ្ទេរប្រាក់អន្តរធនាគារដែលបង្កើតឡើងដោយធនាគារជាតិនៃកម្ពុជា។',
          },
          {
            questionText: 'បើអ្នកដាក់ប្រាក់សន្សំ 1,000 ដុល្លារ ជាមួយអត្រាការប្រាក់សាមញ្ញ 6% ក្នុងមួយឆ្នាំ តើក្រោយ 1 ឆ្នាំអ្នកទទួលបានការប្រាក់ប៉ុន្មាន?',
            options: ['30 ដុល្លារ', '60 ដុល្លារ', '120 ដុល្លារ', '600 ដុល្លារ'],
            correctIndex: 1,
            explanation: 'ការប្រាក់សាមញ្ញ I = P × r × t = 1,000 × 0.06 × 1 = 60 ដុល្លារ។',
          },
        ],
      },
    ],
  },
  {
    slug: 'management',
    nameKm: 'គ្រប់គ្រង',
    nameEn: 'Management',
    description: 'វិញ្ញាសារគោលការណ៍គ្រប់គ្រង យុទ្ធសាស្ត្រអាជីវកម្ម ទីផ្សារ និងធនធានមនុស្ស',
    icon: 'Briefcase',
    color: 'violet',
    exams: [
      {
        title: 'គោលការណ៍គ្រប់គ្រងអង្គភាព និងធនធានមនុស្ស',
        description: 'មុខងារគ្រប់គ្រងទាំង ៤ (POLC) ការវិភាគ SWOT និងភាពជាអ្នកដឹកនាំ',
        difficulty: 'ងាយ',
        timeLimitMinutes: 10,
        questions: [
          {
            questionText: 'តើមុខងារស្នូលទាំង ៤ នៃការគ្រប់គ្រង (POLC) មានអ្វីខ្លះ?',
            options: [
              'ទិញ លក់ ផ្សាយ និងដឹកជញ្ជូន',
              'រៀបចំផែនការ រៀបចំចាត់តាំង ដឹកនាំ និងត្រួតពិនិត្យ',
              'គណនា កត់ត្រា សវនកម្ម និងបង់ពន្ធ',
              'ជ្រើសរើស បណ្តុះបណ្តាល ដំឡើងឋានៈ និងបញ្ឈប់',
            ],
            correctIndex: 1,
            explanation: 'មុខងារគ្រប់គ្រងទាំង ៤ គឺ Planning (រៀបចំផែនការ), Organizing (រៀបចំចាត់តាំង), Leading (ដឹកនាំ) និង Controlling (ត្រួតពិនិត្យ)។',
          },
          {
            questionText: 'ក្នុងការវិភាគ SWOT តើអក្សរ «O» និង «T» តំណាងឱ្យកត្តាអ្វី?',
            options: [
              'កត្តាផ្ទៃក្នុង៖ ចំណុចខ្លាំង និងចំណុចខ្សោយ',
              'កត្តាខាងក្រៅ៖ ឱកាស (Opportunities) និងការគំរាមកំហែង (Threats)',
              'គោលដៅ និងពេលវេលា',
              'ការចំណាយ និងពន្ធដារ',
            ],
            correctIndex: 1,
            explanation: 'SWOT៖ S (Strengths) និង W (Weaknesses) ជាកត្តាផ្ទៃក្នុង ចំណែក O (Opportunities) និង T (Threats) ជាកត្តាបរិស្ថានខាងក្រៅ។',
          },
          {
            questionText: 'តើគោលការណ៍កំណត់គោលដៅ «SMART» មានអក្សរ M តំណាងឱ្យពាក្យអ្វី?',
            options: ['Money (លុយកាក់)', 'Measurable (អាចវាស់វែងបាន)', 'Maximum (អតិបរមា)', 'Monthly (ប្រចាំខែ)'],
            correctIndex: 1,
            explanation: 'SMART = Specific, Measurable (អាចវាស់វែងបាន), Achievable, Relevant, Time-bound។',
          },
          {
            questionText: 'តើសមាសធាតុ 4Ps នៃទីផ្សារ (Marketing Mix) មានអ្វីខ្លះ?',
            options: [
              'Product, Price, Place, Promotion',
              'People, Profit, Plan, Power',
              'Policy, Process, Partner, Payment',
              'Paper, Phone, Post, Print',
            ],
            correctIndex: 0,
            explanation: '4Ps នៃទីផ្សារគឺ ផលិតផល (Product) តម្លៃ (Price) ទីកន្លែងចែកចាយ (Place) និងការផ្សព្វផ្សាយ (Promotion)។',
          },
          {
            questionText: 'តើទ្រឹស្តីតម្រូវការជាថ្នាក់ៗរបស់ Maslow (Maslow’s Hierarchy of Needs) មានកម្រិតមូលដ្ឋានទាបបំផុតជាអ្វី?',
            options: [
              'តម្រូវការកិត្តិយស',
              'តម្រូវការសរីរវិទ្យា (អាហារ ទឹក ទីជម្រក ការសម្រាក)',
              'តម្រូវការសង្គម និងសេចក្តីស្រឡាញ់',
              'តម្រូវការសម្រេចសក្តានុពលខ្លួនឯង',
            ],
            correctIndex: 1,
            explanation: 'កម្រិតមូលដ្ឋានបំផុតរបស់ Maslow គឺតម្រូវការសរីរវិទ្យា (Physiological Needs) ដែលចាំបាច់សម្រាប់ការរស់រានមានជីវិត។',
          },
        ],
      },
    ],
  },
  {
    slug: 'bacii',
    nameKm: 'វិញ្ញាសាត្រៀមប្រឡងបាក់ឌុប',
    nameEn: 'BacII High School Prep',
    description: 'វិញ្ញាសារត្រៀមប្រឡងសញ្ញាបត្រមធ្យមសិក្សាទុតិយភូមិ (ជីវវិទ្យា គីមី ប្រវត្តិ ភូមិវិទ្យា)',
    icon: 'GraduationCap',
    color: 'teal',
    exams: [
      {
        title: 'វិញ្ញាសាត្រៀមបាក់ឌុប — ជីវវិទ្យា និងគីមីវិទ្យា',
        description: 'សំណួរ QCM ត្រៀមប្រឡងបាក់ឌុបថ្នាក់ទី ១២ លើជំពូកសំខាន់ៗ',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 15,
        questions: [
          {
            questionText: 'ក្នុងម៉ូលេគុល ADN (DNA) តើបាសអាសូតអាដេនីន (A) ភ្ជាប់ជាគូជាមួយបាសអាសូតណា?',
            options: ['ស៊ីតូស៊ីន (C)', 'កានីន (G)', 'ទីមីន (T)', 'អ៊ុយរ៉ាស៊ីល (U)'],
            correctIndex: 2,
            explanation: 'ក្នុង ADN៖ A ភ្ជាប់ជាមួយ T (២ សម្ព័ន្ធអ៊ីដ្រូសែន) និង G ភ្ជាប់ជាមួយ C (៣ សម្ព័ន្ធអ៊ីដ្រូសែន)។',
          },
          {
            questionText: 'តើធាតុគីមីណាដែលមាននិមិត្តសញ្ញា «Fe»?',
            options: ['ហ្វ្លុយអ័រ (Fluorine)', 'ដែក (Iron)', 'ទង់ដែង (Copper)', 'ប្រាក់ (Silver)'],
            correctIndex: 1,
            explanation: 'Fe មកពីភាសាឡាតាំង Ferrum ដែលមានន័យថា ដែក (Iron)។',
          },
          {
            questionText: 'តើសូលុយស្យុងដែលមានតម្លៃ pH ស្មើនឹង 7 នៅសីតុណ្ហភាព 25°C ជាសូលុយស្យុងប្រភេទណា?',
            options: ['អាស៊ីតខ្លាំង', 'បាសខ្លាំង', 'ណឺត (Neutral)', 'អាស៊ីតខ្សោយ'],
            correctIndex: 2,
            explanation: 'នៅ 25°C៖ pH < 7 ជាអាស៊ីត, pH = 7 ជាណឺត (ដូចជាទឹកសុទ្ធ), និង pH > 7 ជាបាស។',
          },
          {
            questionText: 'តើដំណើរការដែលរុក្ខជាតិបៃតងប្រើពន្លឺព្រះអាទិត្យដើម្បីបង្កើតគ្លុយកូស និងអុកស៊ីសែនហៅថាអ្វី?',
            options: ['ដំណកដង្ហើមកោសិកា', 'រស្មីសំយោគ (Photosynthesis)', 'មីតូស (Mitosis)', 'អូស្មូស (Osmosis)'],
            correctIndex: 1,
            explanation: 'រស្មីសំយោគកើតឡើងនៅក្នុងក្លរ៉ូប្លាស ដោយប្រើ CO2, ទឹក និងពន្លឺព្រះអាទិត្យ ដើម្បីផលិតគ្លុយកូស និង O2។',
          },
          {
            questionText: 'តើរូបមន្តគីមីរបស់អាស៊ីតស៊ុលផួរិច (Sulfuric Acid) គឺមួយណា?',
            options: ['HCl', 'HNO3', 'H2SO4', 'NaOH'],
            correctIndex: 2,
            explanation: 'H2SO4 ជាអាស៊ីតស៊ុលផួរិច ចំណែក HCl ជាអាស៊ីតក្លរីឌ្រិច និង HNO3 ជាអាស៊ីតនីទ្រិច។',
          },
          {
            questionText: 'តើក្រូម៉ូសូមក្នុងកោសិកាលូតលាស់ធម្មតារបស់មនុស្សមានសរុបប៉ុន្មាន?',
            options: ['២៣ ក្រូម៉ូសូម', '៤៦ ក្រូម៉ូសូម (២៣ គូ)', '៤៨ ក្រូម៉ូសូម', '៦៤ ក្រូម៉ូសូម'],
            correctIndex: 1,
            explanation: 'កោសិកាសូម៉ាទិចរបស់មនុស្សមាន 2n = 46 ក្រូម៉ូសូម (២៣ គូ) ចំណែកកោសិកាភេទ (កាម៉ែត) មាន n = 23។',
          },
        ],
      },
      {
        title: 'វិញ្ញាសាត្រៀមបាក់ឌុប — ប្រវត្តិវិទ្យា និងភូមិវិទ្យា',
        description: 'ព្រឹត្តិការណ៍ប្រវត្តិសាស្ត្រកម្ពុជា សង្គ្រាមលោក និងភូមិវិទ្យាសេដ្ឋកិច្ចកម្ពុជា',
        difficulty: 'មធ្យម',
        timeLimitMinutes: 10,
        questions: [
          {
            questionText: 'តើព្រះរាជាណាចក្រកម្ពុជាទទួលបានឯករាជ្យពេញលេញពីអាណានិគមបារាំងនៅថ្ងៃខែឆ្នាំណា?',
            options: ['ថ្ងៃទី ០៩ ខែវិច្ឆិកា ឆ្នាំ ១៩៥៣', 'ថ្ងៃទី ១៧ ខែមេសា ឆ្នាំ ១៩៧៥', 'ថ្ងៃទី ២៣ ខែតុលា ឆ្នាំ ១៩៩១', 'ថ្ងៃទី ០៧ ខែមករា ឆ្នាំ ១៩៧៩'],
            correctIndex: 0,
            explanation: 'កម្ពុជាទទួលបានឯករាជ្យពេញលេញពីបារាំងនៅថ្ងៃទី ០៩ ខែវិច្ឆិកា ឆ្នាំ ១៩៥៣ ក្រោមព្រះរាជបូជនីយកិច្ចរបស់សម្តេចព្រះនរោត្តម សីហនុ។',
          },
          {
            questionText: 'តើសង្គ្រាមលោកលើកទី ២ បានបញ្ចប់នៅឆ្នាំណា?',
            options: ['ឆ្នាំ ១៩១៨', 'ឆ្នាំ ១៩៣៩', 'ឆ្នាំ ១៩៤៥', 'ឆ្នាំ ១៩៥៤'],
            correctIndex: 2,
            explanation: 'សង្គ្រាមលោកលើកទី ២ ចាប់ផ្តើមពីឆ្នាំ ១៩៣៩ និងបញ្ចប់នៅឆ្នាំ ១៩៤៥។',
          },
          {
            questionText: 'តើបឹងទឹកសាបធំជាងគេបំផុតនៅតំបន់អាស៊ីអាគ្នេយ៍មានឈ្មោះថាអ្វី?',
            options: ['បឹងយក្សឡោម', 'បឹងទន្លេសាប', 'បឹងតូបា', 'បឹងបៃកាល់'],
            correctIndex: 1,
            explanation: 'បឹងទន្លេសាបនៅកម្ពុជាគឺជាបឹងទឹកសាបធំជាងគេបំផុតនៅតំបន់អាស៊ីអាគ្នេយ៍។',
          },
          {
            questionText: 'តើកិច្ចព្រមព្រៀងសន្តិភាពទីក្រុងប៉ារីសស្តីពីកម្ពុជាត្រូវបានចុះហត្ថលេខានៅថ្ងៃខែឆ្នាំណា?',
            options: ['ថ្ងៃទី ២៣ ខែតុលា ឆ្នាំ ១៩៩១', 'ថ្ងៃទី ២៤ ខែកញ្ញា ឆ្នាំ ១៩៩៣', 'ថ្ងៃទី ៣០ ខែមេសា ឆ្នាំ ១៩៩៩', 'ថ្ងៃទី ០៩ ខែវិច្ឆិកា ឆ្នាំ ១៩៥៣'],
            correctIndex: 0,
            explanation: 'កិច្ចព្រមព្រៀងសន្តិភាពទីក្រុងប៉ារីសត្រូវបានចុះហត្ថលេខានៅថ្ងៃទី ២៣ ខែតុលា ឆ្នាំ ១៩៩១។',
          },
          {
            questionText: 'តើភ្នំខ្ពស់ជាងគេបំផុតនៅប្រទេសកម្ពុជាមានឈ្មោះថាអ្វី?',
            options: ['ភ្នំគូលែន', 'ភ្នំបូកគោ', 'ភ្នំឱរ៉ាល់', 'ភ្នំសន្ទុក'],
            correctIndex: 2,
            explanation: 'ភ្នំឱរ៉ាល់ស្ថិតនៅខេត្តកំពង់ស្ពឺ មានកម្ពស់ ១,៨១៣ ម៉ែត្រ ជាភ្នំខ្ពស់ជាងគេនៅកម្ពុជា។',
          },
        ],
      },
    ],
  },
  {
    slug: 'general-knowledge',
    nameKm: 'ចំណេះដឹងទូទៅ',
    nameEn: 'General Knowledge',
    description: 'វិញ្ញាសារវប្បធម៌ទូទៅ ប្រវត្តិសាស្ត្រខ្មែរ អាស៊ាន វិទ្យាសាស្ត្រ និងសង្គមបច្ចុប្បន្ន',
    icon: 'Globe',
    color: 'sky',
    exams: [
      {
        title: 'វប្បធម៌ទូទៅ ប្រវត្តិសាស្ត្រខ្មែរ និងអាស៊ាន',
        description: 'សំណួរចំណេះដឹងទូទៅសម្រាប់ការប្រឡងជ្រើសរើស និងការពង្រីកពុទ្ធិប្រចាំថ្ងៃ',
        difficulty: 'ងាយ',
        timeLimitMinutes: 10,
        questions: [
          {
            questionText: 'តើប្រាសាទអង្គរវត្តត្រូវបានកសាងឡើងក្នុងរជ្ជកាលព្រះមហាក្សត្រអង្គណា?',
            options: ['ព្រះបាទជ័យវរ្ម័នទី ៧', 'ព្រះបាទសូរ្យវរ្ម័នទី ២', 'ព្រះបាទយសោវរ្ម័នទី ១', 'ព្រះបាទជ័យវរ្ម័នទី ២'],
            correctIndex: 1,
            explanation: 'ប្រាសាទអង្គរវត្តត្រូវបានកសាងឡើងនៅដើមសតវត្សទី ១២ ក្នុងរជ្ជកាលព្រះបាទសូរ្យវរ្ម័នទី ២។',
          },
          {
            questionText: 'តើប្រទេសកម្ពុជាបានចូលជាសមាជិកពេញសិទ្ធិនៃសមាគមអាស៊ាន (ASEAN) នៅថ្ងៃខែឆ្នាំណា?',
            options: ['ថ្ងៃទី ០៨ ខែសីហា ឆ្នាំ ១៩៦៧', 'ថ្ងៃទី ៣០ ខែមេសា ឆ្នាំ ១៩៩៩', 'ថ្ងៃទី ២៤ ខែកញ្ញា ឆ្នាំ ១៩៩៣', 'ថ្ងៃទី ១៤ ខែធ្នូ ឆ្នាំ ១៩៥៥'],
            correctIndex: 1,
            explanation: 'កម្ពុជាបានចូលជាសមាជិកទី ១០ នៃអាស៊ាននៅថ្ងៃទី ៣០ ខែមេសា ឆ្នាំ ១៩៩៩។',
          },
          {
            questionText: 'តើផ្ការំដួលត្រូវបានប្រកាសជាផ្កាតំណាងជាតិកម្ពុជានៅឆ្នាំណា?',
            options: ['ឆ្នាំ ១៩៩៣', 'ឆ្នាំ ២០០០', 'ឆ្នាំ ២០០៥', 'ឆ្នាំ ២០១០'],
            correctIndex: 2,
            explanation: 'ផ្ការំដួលត្រូវបានកំណត់ជាផ្កាតំណាងជាតិនៃព្រះរាជាណាចក្រកម្ពុជាតាមព្រះរាជក្រឹត្យឆ្នាំ ២០០៥។',
          },
          {
            questionText: 'តើរមណីយដ្ឋានអង្គរត្រូវបានចុះបញ្ជីជាសម្បត្តិបេតិកភណ្ឌពិភពលោករបស់អង្គការយូណេស្កូនៅឆ្នាំណា?',
            options: ['ឆ្នាំ ១៩៩២', 'ឆ្នាំ ១៩៩៨', 'ឆ្នាំ ២០០៣', 'ឆ្នាំ ២០០៨'],
            correctIndex: 0,
            explanation: 'រមណីយដ្ឋានអង្គរត្រូវបានចុះបញ្ជីជាបេតិកភណ្ឌពិភពលោកនៅថ្ងៃទី ១៤ ខែធ្នូ ឆ្នាំ ១៩៩២។',
          },
          {
            questionText: 'តើទន្លេមេគង្គហូរកាត់ប្រទេសចំនួនប៉ុន្មាន?',
            options: ['៤ ប្រទេស', '៥ ប្រទេស', '៦ ប្រទេស', '៧ ប្រទេស'],
            correctIndex: 2,
            explanation: 'ទន្លេមេគង្គហូរកាត់ ៦ ប្រទេស គឺ ចិន មីយ៉ាន់ម៉ា ឡាវ ថៃ កម្ពុជា និងវៀតណាម។',
          },
          {
            questionText: 'តើពាក្យ «QCM» មកពីភាសាបារាំងពេញថាអ្វី?',
            options: [
              'Question à Choix Multiple',
              'Qualité de Contrôle Mondial',
              'Question de Culture Moderne',
              'Quiz Central de Mémoire',
            ],
            correctIndex: 0,
            explanation: 'QCM ជាអក្សរកាត់ពីភាសាបារាំង «Question à Choix Multiple» ដែលមានន័យថាសំណួរពហុជ្រើសរើស។',
          },
        ],
      },
    ],
  },
];

export const FULL_SEED_MAJORS = SEED_MAJORS.map((m) => ({
  ...m,
  exams: [...m.exams, ...(EXTRA_EXAMS_BY_SLUG[m.slug] || [])],
}));

export async function seedInitialData() {
  const db = await getDb();
  const verRow = await db.get("SELECT value FROM settings WHERE key = 'seed_version'");
  if (verRow?.value === SEED_VERSION) return;

  let addedExams = 0;
  let addedQuestions = 0;

  await db.transaction(async (tx) => {
    if (db.dialect === 'postgres') {
      await tx.run('SELECT pg_advisory_xact_lock(738291)');
    }
    const insideVer = await tx.get("SELECT value FROM settings WHERE key = 'seed_version'");
    if (insideVer?.value === SEED_VERSION) return;

    const existingMajors = await tx.all('SELECT id, slug FROM majors');
    const majorIdBySlug = new Map(existingMajors.map((m) => [m.slug, Number(m.id)]));

    const existingExams = await tx.all('SELECT major_id, title FROM exams');
    const examKeySet = new Set(existingExams.map((e) => `${Number(e.major_id)}::${e.title}`));

    for (let mIdx = 0; mIdx < FULL_SEED_MAJORS.length; mIdx++) {
      const major = FULL_SEED_MAJORS[mIdx];
      let majorId = majorIdBySlug.get(major.slug);

      if (!majorId) {
        const mRes = await tx.insert(
          `INSERT INTO majors (slug, name_km, name_en, description, icon, color, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            major.slug,
            major.nameKm,
            major.nameEn,
            major.description,
            major.icon,
            major.color,
            mIdx + 1,
          ]
        );
        majorId = Number(mRes.lastInsertRowid);
        majorIdBySlug.set(major.slug, majorId);
      }

      for (const exam of major.exams) {
        if (examKeySet.has(`${majorId}::${exam.title}`)) continue;

        const eRes = await tx.insert(
          `INSERT INTO exams (major_id, title, description, difficulty, time_limit_minutes, source_type, published)
           VALUES (?, ?, ?, ?, ?, 'manual', 1)`,
          [majorId, exam.title, exam.description, exam.difficulty, exam.timeLimitMinutes]
        );
        const examId = Number(eRes.lastInsertRowid);
        addedExams++;

        if (exam.questions.length > 0) {
          const placeholders = exam.questions.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
          const params = [];
          for (let qIdx = 0; qIdx < exam.questions.length; qIdx++) {
            const q = exam.questions[qIdx];
            params.push(
              examId,
              q.questionText,
              JSON.stringify(q.options),
              q.correctIndex,
              q.explanation,
              qIdx + 1
            );
          }
          await tx.run(
            `INSERT INTO questions (exam_id, question_text, options_json, correct_index, explanation, sort_order)
             VALUES ${placeholders}`,
            params
          );
          addedQuestions += exam.questions.length;
        }
      }
    }

    await tx.run(
      `INSERT INTO settings (key, value) VALUES ('seed_version', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [SEED_VERSION]
    );
  });

  if (addedExams > 0) {
    console.log(
      `[Seed] Synced ${addedExams} exams (${addedQuestions} questions) -> ${SEED_VERSION}.`
    );
  }
}
