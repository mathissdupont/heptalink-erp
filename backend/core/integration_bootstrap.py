"""
Merkezi entegrasyon bootstrap'i
- Modül registry ve ilişkileri tek yerde tanımlar.
- Idempotent: Mevcut modülleri günceller, ilişkiler varsa eklenmez.
"""
from __future__ import annotations

import logging
from typing import Dict, List

from backend.core.system_init import register_module, create_module_relationship
from backend.core.module_manager import get_module_manager

logger = logging.getLogger(__name__)


MODULE_DEFS: List[Dict] = [
    {"name": "personnel", "displayName": "Personnel", "description": "Çalışan ve bordro yönetimi", "icon": "👥", "color": "#3498db"},
    {"name": "accounting", "displayName": "Accounting", "description": "Gelir / gider ve muhasebe", "icon": "💰", "color": "#27ae60"},
    {"name": "sales", "displayName": "Sales", "description": "Satış ve faturalama", "icon": "🧾", "color": "#f1c40f"},
    {"name": "inventory", "displayName": "Inventory", "description": "Stok ve depo", "icon": "📦", "color": "#8e44ad"},
    {"name": "procurement", "displayName": "Procurement", "description": "Satınalma", "icon": "🛒", "color": "#e67e22"},
    {"name": "projects", "displayName": "Projects", "description": "Proje maliyet ve işçilik", "icon": "📌", "color": "#2980b9"},
    {"name": "maintenance", "displayName": "Maintenance", "description": "Bakım ve servis", "icon": "🛠", "color": "#16a085"},
    {"name": "quality", "displayName": "Quality", "description": "Kalite / hurda", "icon": "✅", "color": "#2ecc71"},
    {"name": "crm", "displayName": "CRM", "description": "Müşteri ilişkileri", "icon": "🤝", "color": "#9b59b6"},
    {"name": "documents", "displayName": "Documents", "description": "Döküman yönetimi", "icon": "📄", "color": "#95a5a6"},
    {"name": "admin", "displayName": "Admin/Auth", "description": "Kullanıcı ve yetki", "icon": "🔑", "color": "#34495e"},
]

# (source, target, type)
RELATIONSHIPS = [
    ("sales", "accounting", "depends_on"),
    ("sales", "inventory", "depends_on"),
    ("sales", "crm", "depends_on"),
    ("procurement", "accounting", "depends_on"),
    ("procurement", "inventory", "depends_on"),
    ("procurement", "quality", "depends_on"),
    ("personnel", "accounting", "depends_on"),
    ("personnel", "projects", "depends_on"),
    ("projects", "accounting", "depends_on"),
    ("projects", "procurement", "depends_on"),
    ("projects", "personnel", "depends_on"),
    ("maintenance", "inventory", "depends_on"),
    ("maintenance", "accounting", "depends_on"),
    ("quality", "inventory", "depends_on"),
    ("quality", "accounting", "depends_on"),
]


def bootstrap_modules() -> None:
    """Register modules and relationships idempotently."""
    manager = get_module_manager()

    # Register / update modules
    for module in MODULE_DEFS:
        try:
            register_module(module["name"], module)
        except Exception as exc:  # keep going
            logger.warning("Module register skipped (%s): %s", module["name"], exc)

    # Build name->id map
    name_to_id: Dict[str, int] = {}
    for m in manager.get_all_modules():
        name_to_id[m["name"]] = m["id"]

    # Register relationships if missing
    for source, target, rel_type in RELATIONSHIPS:
        sid = name_to_id.get(source)
        tid = name_to_id.get(target)
        if not sid or not tid:
            logger.warning("Relationship skipped %s -> %s (missing ids)", source, target)
            continue
        # Avoid duplicates
        existing = [
            rel for rel in manager.get_module_relationships(sid, direction="source")
            if rel.get("targetModuleId") == tid and rel.get("type") == rel_type
        ]
        if existing:
            continue
        try:
            manager.create_relationship(sid, tid, rel_type, metadata={})
        except Exception as exc:
            logger.warning("Relationship skipped %s -> %s: %s", source, target, exc)

    logger.info("✅ Integration bootstrap completed")


__all__ = ["bootstrap_modules", "MODULE_DEFS", "RELATIONSHIPS"]
