from django.test import override_settings
from rest_framework.test import APITestCase
from app.models.auth import User, StudentProfile
from app.views.demo_auth import DEMO_ID, DEMO_PHONE, DEMO_PASSWORD


@override_settings(DEBUG=True, PDP_DEMO_LOGIN=True, ALLOWED_HOSTS=['localhost'])
class DemoAuthTests(APITestCase):
    def setUp(self):
        self.client.defaults.update(HTTP_HOST='localhost', REMOTE_ADDR='127.0.0.1')

    def test_demo_login_and_dashboard(self):
        self.assertEqual(self.client.get('/auth/demo').status_code, 200)
        result = self.client.post('/auth/demo', {'phone_number': DEMO_PHONE, 'password': DEMO_PASSWORD}, format='json')
        self.assertEqual(result.status_code, 200)
        user = User.objects.get(pk=DEMO_ID)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.has_usable_password())
        self.assertTrue(StudentProfile.objects.filter(user=user).exists())
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + result.data['access_token'])
        self.assertEqual(self.client.get('/api/student/dashboard').status_code, 200)

    def test_wrong_password(self):
        self.assertEqual(self.client.post('/auth/demo', {'phone_number': DEMO_PHONE, 'password': 'wrong'}, format='json').status_code, 400)
        self.assertFalse(User.objects.filter(pk=DEMO_ID).exists())

    def test_existing_phone_is_not_taken_over(self):
        existing = User.objects.create_user(phone_number=DEMO_PHONE, password='ExistingPassword123')
        self.assertEqual(self.client.post('/auth/demo', {'phone_number': DEMO_PHONE, 'password': DEMO_PASSWORD}, format='json').status_code, 409)
        existing.refresh_from_db()
        self.assertTrue(existing.check_password('ExistingPassword123'))

    @override_settings(DEBUG=False)
    def test_demo_disabled_in_production(self):
        self.assertEqual(self.client.get('/auth/demo').status_code, 404)
        self.assertEqual(self.client.post('/auth/demo', {'phone_number': DEMO_PHONE, 'password': DEMO_PASSWORD}, format='json').status_code, 404)

    def test_curriculum_rewards_and_purchase(self):
        from app.models.question import Question
        from app.models.coin import CoinProduct, CoinOrder
        from app.services.demo_content import COURSE_NAME
        from django.core.management import call_command
        result = self.client.post('/auth/demo', {'phone_number': DEMO_PHONE, 'password': DEMO_PASSWORD}, format='json')
        self.assertEqual(result.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION='Bearer ' + result.data['access_token'])
        profile = StudentProfile.objects.get(user_id=DEMO_ID)
        self.assertEqual(profile.course.name, COURSE_NAME)
        self.assertEqual(Question.objects.filter(lesson__course=profile.course).count(), 30)
        available = self.client.get('/api/student/tests/lessons')
        self.assertEqual(available.status_code, 200)
        module = available.data['data']['modules'][0]
        lesson = module['lessons'][0]
        self.assertEqual(lesson['questions_count'], 5)
        catalog = self.client.get('/api/student/shop').data['data']
        self.assertEqual(len(catalog['products']), 8)
        product = catalog['products'][0]
        buy_url = '/api/student/shop/orders/create/'
        self.assertEqual(self.client.post(buy_url, {'product_id': product['id']}, format='json').status_code, 400)
        started = self.client.post('/api/student/tests/start/', {'lesson_id': lesson['id'], 'module_id': module['id']}, format='json')
        self.assertEqual(started.status_code, 201, started.data)
        sid = started.data['session']['session_id']
        for question in Question.objects.filter(lesson_id=lesson['id']):
            response = self.client.post(f'/api/student/tests/during/{sid}/answer/', {'question_id': question.pk, 'selected_option': question.correct_option}, format='json')
            self.assertEqual(response.status_code, 200, response.data)
        result = self.client.get(f'/api/student/tests/sessions/{sid}/result/')
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.data['data']['percent'], 100)
        profile.refresh_from_db()
        self.assertEqual(profile.total_coin, 5)
        bought = self.client.post(buy_url, {'product_id': product['id']}, format='json')
        self.assertEqual(bought.status_code, 201, bought.data)
        self.assertEqual(bought.data['data']['balance'], 4)
        self.assertEqual(CoinProduct.objects.get(pk=product['id']).stock, product['stock'] - 1)
        self.assertEqual(CoinOrder.objects.filter(student_profile=profile).count(), 1)
        call_command('seed_demo_catalog', verbosity=0)
        profile.refresh_from_db()
        self.assertEqual(profile.total_coin, 4)
        self.assertEqual(CoinProduct.objects.get(pk=product['id']).stock, product['stock'] - 1)
        self.assertEqual(Question.objects.filter(lesson__course=profile.course).count(), 30)
        self.assertEqual(self.client.post(buy_url, {'product_id': product['id']}, format='json').status_code, 400)
