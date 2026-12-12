"""Local sample curriculum, with normal test and shop database records."""
from uuid import UUID, uuid5, NAMESPACE_URL
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction
from app.models.question import Course, Module, Lesson, Question
from app.models.coin import CoinProduct

DEMO_ID = UUID('bbf188e3-4e60-4eb6-bac0-01a6d2701101')
DEMO_PHONE = '+998000000001'
DEMO_PASSWORD = 'Demo12345'
COURSE_NAME = 'Python — Demo'

# Each record is prompt (UZ|RU|EN), four options and zero-based correct index.
CURRICULUM = [
    ('Python asoslari', [
        ('O‘zgaruvchilar va turlar', [
            ('Qaysi yozuv x ga 5 qiymatini beradi?|Какая запись присваивает x число 5?|Which assigns 5 to x?', ['x == 5','x = 5','5 = x','x: 5'], 1),
            ('type(42) qaysi tur?|Какой тип у 42?|What is the type of 42?', ['str','float','int','bool'], 2),
            ('type("hello") qaysi tur?|Какой тип у "hello"?|What is the type of "hello"?', ['str','int','list','float'], 0),
            ('int("12") natijasi?|Результат int("12")?|Result of int("12")?', ['"12"','1','0','12'], 3),
            ('Qaysi qiymat bool turida?|Какое значение имеет тип bool?|Which value is a bool?', ['"True"','True','1','3.0'], 1),
        ]),
        ('Operatorlar va hisoblash', [
            ('7 + 3 * 2 natijasi?|Результат 7 + 3 * 2?|Result of 7 + 3 * 2?', ['20','10','13','17'], 2),
            ('10 // 3 natijasi?|Результат 10 // 3?|Result of 10 // 3?', ['3','3.33','1','0'], 0),
            ('10 % 3 natijasi?|Результат 10 % 3?|Result of 10 % 3?', ['0','3','10','1'], 3),
            ('2 ** 4 natijasi?|Результат 2 ** 4?|Result of 2 ** 4?', ['8','16','6','24'], 1),
            ('5 > 2 natijasi?|Результат 5 > 2?|Result of 5 > 2?', ['False','None','True','5'], 2),
        ]),
        ('Satrlar va kiritish', [
            ('len("Python") natijasi?|Результат len("Python")?|Result of len("Python")?', ['6','5','7','0'], 0),
            ('"abc"[0] natijasi?|Результат "abc"[0]?|Result of "abc"[0]?', ['b','c','0','a'], 3),
            ('"hi".upper() natijasi?|Результат "hi".upper()?|Result of "hi".upper()?', ['hi','HI','Hi','hI'], 1),
            ('Qaysi funksiya ekranga chiqaradi?|Какая функция выводит текст?|Which function displays text?', ['input()','len()','print()','int()'], 2),
            ('input() odatda qaysi tur qaytaradi?|Какой тип возвращает input()?|Which type does input() return?', ['str','bool','int','list'], 0),
        ]),
    ]),
    ('Mantiq va amaliy Python', [
        ('Shart operatorlari', [
            ('Shartni tekshirish uchun qaysi kalit so‘z?|Какое слово проверяет условие?|Which keyword checks a condition?', ['for','if','def','import'], 1),
            ('True and False natijasi?|Результат True and False?|Result of True and False?', ['True','1','None','False'], 3),
            ('not False natijasi?|Результат not False?|Result of not False?', ['True','False','None','0'], 0),
            ('Tenglikni tekshirish operatori?|Оператор проверки равенства?|Equality comparison operator?', ['=','!=','==','>='], 2),
            ('if sharti yolg‘on bo‘lsa, qaysi blok ishlaydi?|Какой блок выполняется при ложном if?|Which block runs when if is false?', ['for','else','def','import'], 1),
        ]),
        ('Ro‘yxatlar va sikllar', [
            ('len([1, 2, 3]) natijasi?|Результат len([1, 2, 3])?|Result of len([1, 2, 3])?', ['2','4','3','1'], 2),
            ('[10, 20, 30][-1] natijasi?|Результат [10, 20, 30][-1]?|Result of [10, 20, 30][-1]?', ['30','10','20','-1'], 0),
            ('Ro‘yxat oxiriga qo‘shuvchi metod?|Метод добавления в конец списка?|Method that appends to a list?', ['pop','clear','sort','append'], 3),
            ('list(range(3)) natijasi?|Результат list(range(3))?|Result of list(range(3))?', ['[1, 2, 3]','[0, 1, 2]','[0, 1, 2, 3]','[3]'], 1),
            ('Siklni darhol tugatuvchi so‘z?|Слово для выхода из цикла?|Keyword that exits a loop?', ['continue','pass','break','def'], 2),
        ]),
        ('Funksiyalar va lug‘atlar', [
            ('Funksiya yaratish kalit so‘zi?|Ключевое слово объявления функции?|Keyword for defining a function?', ['def','if','while','class'], 0),
            ('Funksiyadan qiymat qaytaruvchi so‘z?|Слово возврата значения из функции?|Keyword that returns a value?', ['print','yield from','pass','return'], 3),
            ('{"x": 7}["x"] natijasi?|Результат {"x": 7}["x"]?|Result of {"x": 7}["x"]?', ['"x"','7','0','None'], 1),
            ('sum([2, 3, 4]) natijasi?|Результат sum([2, 3, 4])?|Result of sum([2, 3, 4])?', ['6','24','9','3'], 2),
            ('max(3, 9, 2) natijasi?|Результат max(3, 9, 2)?|Result of max(3, 9, 2)?', ['9','2','3','14'], 0),
        ]),
    ]),
]

GIFTS = [
    ('Ruchka', 'academy', 1, '🖊️', 'pen'),
    ('Stikerlar to‘plami', 'special', 2, '⭐', 'stickers'),
    ('Bloknot', 'academy', 3, '📒', 'notebook'),
    ('Kitob belgisi', 'book', 4, '🔖', 'bookmark'),
    ('Python mini qo‘llanma', 'book', 5, '📘', 'book'),
    ('Kalit osma', 'special', 6, '🔑', 'keyring'),
    ('Sichqoncha gilamchasi', 'gadget', 8, '🖱️', 'mousepad'),
    ('Quloqchin', 'gadget', 12, '🎧', 'headphones'),
]


def gift_id(slug):
    return uuid5(NAMESPACE_URL, "pdp-local-demo-gift-v1/" + slug)


DEMO_GIFT_IDS = tuple(gift_id(row[4]) for row in GIFTS)


def enabled():
    return (settings.DEBUG and getattr(settings, 'PDP_DEMO_LOGIN', False)
            and settings.DATABASES['default']['ENGINE'] == 'django.db.backends.sqlite3')


def i18n(value):
    parts = value.split('|')
    return dict(zip(('uz','ru','en'), parts if len(parts) == 3 else [value]*3))


@transaction.atomic
def ensure_demo_content(profile=None):
    if not enabled():
        raise ValidationError('Demo content is local only.')
    course, _ = Course.objects.get_or_create(name=COURSE_NAME, defaults={
        'description': 'Lokal sinov uchun Python kursi: 6 test, 30 savol.',
        'image_url': 'static/img/course-logos/python.webp', 'sort_order': 99,
        'is_active': True,
    })
    for mo, (module_name, lessons) in enumerate(CURRICULUM, 1):
        module, _ = Module.objects.get_or_create(course=course, order=mo, defaults={'name': module_name})
        for lo, (lesson_name, questions) in enumerate(lessons, 1):
            lesson, _ = Lesson.objects.get_or_create(module=module, order=lo, defaults={'course':course, 'name':lesson_name})
            for prompt, choices, correct in questions:
                text = i18n(prompt)
                Question.objects.get_or_create(lesson=lesson, text=text, defaults={
                    'options': {key: i18n(choice) for key, choice in zip('ABCD', choices)},
                    'correct_option': 'ABCD'[correct], 'images': {},
                })
    for name, category, price, emoji, slug in GIFTS:
        # Stable IDs keep stock and history intact on subsequent logins.
        pk = gift_id(slug)
        CoinProduct.objects.get_or_create(pk=pk, defaults={
            'name': name + ' (demo)', 'description': 'Mahalliy sinov sovg‘asi; real yetkazib berish nazarda tutilmagan.',
            'price':price, 'stock':20, 'category':category, 'emoji':emoji,
            'image_url': 'static/img/demo-gifts/' + slug + '.svg', 'is_active':True,
        })
    if profile is not None:
        if (profile.user_id != DEMO_ID or profile.external_id or profile.pdp_access_token
                or profile.user.phone_number != DEMO_PHONE or not profile.user.is_student
                or profile.user.is_staff or profile.user.is_superuser or profile.user.has_usable_password()):
            raise ValidationError('Only the isolated demo account can be assigned this course.')
        if profile.course_id != course.pk:
            profile.course = course
            profile.group_name = 'DEMO'
            profile.save(update_fields=['course', 'group_name', 'updated_at'])
    return course
