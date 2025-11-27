from django.test import TestCase, Client
from django.urls import reverse
from django.utils import timezone
from .models import Todo


class TodoModelTest(TestCase):
    def setUp(self):
        """Set up test data"""
        self.todo = Todo.objects.create(
            title="Test Todo",
            description="This is a test todo item",
            due_date=timezone.now()
        )

    def test_todo_creation(self):
        """Test that a Todo object is created correctly"""
        self.assertEqual(self.todo.title, "Test Todo")
        self.assertEqual(self.todo.description, "This is a test todo item")
        self.assertFalse(self.todo.completed)
        self.assertIsNotNone(self.todo.created_at)

    def test_todo_string_representation(self):
        """Test the string representation of a Todo object"""
        self.assertEqual(str(self.todo), "Test Todo")


class TodoViewsTest(TestCase):
    def setUp(self):
        """Set up test client and sample data"""
        self.client = Client()

    def test_todo_list_view(self):
        """Test the todo list view"""
        response = self.client.get(reverse('todo_list'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'todos/todo_list.html')

    def test_todo_create_view_get(self):
        """Test the todo create view GET request"""
        response = self.client.get(reverse('todo_create'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'todos/todo_form.html')

    def test_todo_create_view_post(self):
        """Test the todo create view POST request"""
        data = {
            'title': 'New Todo',
            'description': 'This is a new todo item',
            'due_date': '2025-12-31 10:00:00'
        }
        response = self.client.post(reverse('todo_create'), data)
        self.assertEqual(response.status_code, 302)  # Redirect after successful creation
        self.assertEqual(Todo.objects.count(), 1)
        self.assertEqual(Todo.objects.get().title, 'New Todo')

    def test_todo_detail_view(self):
        """Test the todo detail view"""
        # Create a todo item first
        todo = Todo.objects.create(
            title="Detail Test Todo",
            description="This is for detail view test"
        )
        response = self.client.get(reverse('todo_detail', kwargs={'pk': todo.pk}))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'todos/todo_detail.html')

    def test_todo_update_view_get(self):
        """Test the todo update view GET request"""
        # Create a todo item first
        todo = Todo.objects.create(
            title="Update Test Todo",
            description="This is for update view test"
        )
        response = self.client.get(reverse('todo_update', kwargs={'pk': todo.pk}))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'todos/todo_form.html')

    def test_todo_update_view_post(self):
        """Test the todo update view POST request"""
        # Create a todo item first
        todo = Todo.objects.create(
            title="Original Todo",
            description="Original description"
        )
        data = {
            'title': 'Updated Todo',
            'description': 'Updated description',
            'due_date': '2025-12-31 10:00:00'
        }
        response = self.client.post(reverse('todo_update', kwargs={'pk': todo.pk}), data)
        self.assertEqual(response.status_code, 302)  # Redirect after successful update
        updated_todo = Todo.objects.get(pk=todo.pk)
        self.assertEqual(updated_todo.title, 'Updated Todo')
        self.assertEqual(updated_todo.description, 'Updated description')

    def test_todo_delete_view_post(self):
        """Test the todo delete view POST request"""
        # Create a todo item first
        todo = Todo.objects.create(
            title="Delete Test Todo",
            description="This is for delete view test"
        )
        self.assertEqual(Todo.objects.count(), 1)

        response = self.client.post(reverse('todo_delete', kwargs={'pk': todo.pk}))
        self.assertEqual(response.status_code, 302)  # Redirect after successful deletion
        self.assertEqual(Todo.objects.count(), 0)

    def test_toggle_todo_status_view(self):
        """Test the toggle todo status view"""
        # Create a todo item first
        todo = Todo.objects.create(
            title="Toggle Test Todo",
            description="This is for toggle status test"
        )
        self.assertFalse(todo.completed)  # Initially not completed

        response = self.client.get(reverse('toggle_todo_status', kwargs={'pk': todo.pk}))
        self.assertEqual(response.status_code, 302)  # Redirect after toggle

        # Refresh the todo object from database
        todo.refresh_from_db()
        self.assertTrue(todo.completed)  # Should be completed after toggling

    def test_todo_form_validation(self):
        """Test form validation with empty title (title is required)"""
        data = {
            'title': '',  # Empty title should fail validation
            'description': 'A description without a title',
            'due_date': '2025-12-31 10:00:00'
        }
        response = self.client.post(reverse('todo_create'), data)
        # Should stay on the form page due to validation errors
        self.assertContains(response, 'This field is required')
        self.assertEqual(Todo.objects.count(), 0)
