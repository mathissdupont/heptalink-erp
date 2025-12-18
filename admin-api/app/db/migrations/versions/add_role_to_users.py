"""
Revision to add 'role' column to users table
"""
from alembic import op
import sqlalchemy as sa

def upgrade():
    op.add_column('users', sa.Column('role', sa.String(), nullable=True, server_default='employee'))

def downgrade():
    op.drop_column('users', 'role')
