from django.test import SimpleTestCase, override_settings
from django.urls import reverse


class PortalPageTests(SimpleTestCase):
    def test_home_and_practice(self):
        for url in [reverse('portal-home'), '/practice.html', '/login.html']:
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertIn('text/html', response['Content-Type'])
            self.assertIn(b'PDP', b''.join(response.streaming_content))

    def test_unknown_page_not_served(self):
        self.assertEqual(self.client.get('/unknown.html').status_code, 404)

    def test_post_not_allowed(self):
        self.assertEqual(self.client.post('/practice.html').status_code, 405)

    def test_swagger_route(self):
        self.assertEqual(reverse('schema-swagger-ui'), '/swagger/')
