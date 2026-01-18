import secrets
import string

def generate_api_secret_key(length=64):
    # Characters: uppercase, lowercase letters and digits
    characters = string.ascii_letters + string.digits
    # Generate a secure random key
    return ''.join(secrets.choice(characters) for _ in range(length))

# Example usage
api_key = generate_api_secret_key()
print(api_key)
