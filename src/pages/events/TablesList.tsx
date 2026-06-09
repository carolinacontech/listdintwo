import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Grid3X3, Plus, Edit2, Trash2, Users, X, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import type { Table, Guest } from '../../types/database';

interface TableWithGuests extends Table {
  guests: Guest[];
  assignedCount: number;
}

export function TablesList() {
  const { id: eventId } = useParams();
  const [tables, setTables] = useState<TableWithGuests[]>([]);
  const [unassignedGuests, setUnassignedGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddTable, setShowAddTable] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [draggedGuestId, setDraggedGuestId] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  const [newTable, setNewTable] = useState({
    name: '',
    capacity: 8,
    shape: 'round' as 'round' | 'rectangular',
  });

  useEffect(() => {
    if (eventId) fetchData();
  }, [eventId]);

  const fetchData = async () => {
    setLoading(true);

    const { data: tablesData } = await supabase
      .from('tables')
      .select('*')
      .eq('event_id', eventId);

    const { data: guestsData } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId)
      .eq('rsvp_status', 'confirmed');

    const { data: assignmentsData } = await supabase
      .from('seat_assignments')
      .select('*')
      .in('table_id', tablesData?.map(t => t.id) || []);

    const assignmentsMap = new Map<string, string>();
    assignmentsData?.forEach(a => {
      assignmentsMap.set(a.guest_id, a.table_id);
    });

    const tablesWithGuests: TableWithGuests[] = tablesData?.map(table => {
      const tableGuests = guestsData?.filter(g => assignmentsMap.get(g.id) === table.id) || [];
      return {
        ...table,
        guests: tableGuests,
        assignedCount: tableGuests.length,
      };
    }) || [];

    setTables(tablesWithGuests);

    const assignedGuestIds = new Set(assignmentsData?.map(a => a.guest_id) || []);
    const unassigned = guestsData?.filter(g => !assignedGuestIds.has(g.id)) || [];
    setUnassignedGuests(unassigned);

    setLoading(false);
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase
      .from('tables')
      .insert({
        event_id: eventId,
        name: newTable.name,
        capacity: newTable.capacity,
        shape: newTable.shape,
      });

    if (!error) {
      setShowAddTable(false);
      setNewTable({ name: '', capacity: 8, shape: 'round' });
      fetchData();
    }
  };

  const handleUpdateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTable) return;

    const { error } = await supabase
      .from('tables')
      .update({
        name: editingTable.name,
        capacity: editingTable.capacity,
        shape: editingTable.shape,
      })
      .eq('id', editingTable.id);

    if (!error) {
      setEditingTable(null);
      fetchData();
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    if (!confirm('Are you sure you want to delete this table? Guests will be unassigned.')) return;
    await supabase.from('seat_assignments').delete().eq('table_id', tableId);
    await supabase.from('tables').delete().eq('id', tableId);
    fetchData();
  };

  const handleUnassignGuest = async (guestId: string) => {
    await supabase.from('seat_assignments').delete().eq('guest_id', guestId);
    fetchData();
  };

  const handleDragStart = (guestId: string) => {
    setDraggedGuestId(guestId);
  };

  const handleDragOver = (e: React.DragEvent, zoneId: string) => {
    e.preventDefault();
    setDragOverZone(zoneId);
  };

  const handleDrop = async (e: React.DragEvent, zoneId: string) => {
    e.preventDefault();
    setDragOverZone(null);

    if (!draggedGuestId) return;

    if (zoneId === 'unassigned') {
      await supabase.from('seat_assignments').delete().eq('guest_id', draggedGuestId);
      fetchData();
    } else {
      const tableId = zoneId.replace('table-', '');
      const table = tables.find(t => t.id === tableId);

      if (table && table.assignedCount >= table.capacity) {
        alert('Esta mesa está llena');
        return;
      }

      await supabase.from('seat_assignments').delete().eq('guest_id', draggedGuestId);
      await supabase.from('seat_assignments').insert({
        table_id: tableId,
        guest_id: draggedGuestId,
      });

      fetchData();
    }

    setDraggedGuestId(null);
  };

  const handleDragEnd = () => {
    setDraggedGuestId(null);
    setDragOverZone(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-brand-cream">Loading...</div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link to={`/events/${eventId}`} className="text-brand-cream/60 hover:text-brand-cream text-sm">
            ← Back to Event
          </Link>
          <h1 className="text-3xl font-serif text-brand-cream mt-2">Seating Arrangement</h1>
          <p className="text-brand-cream/60 mt-1">Drag and drop guests to assign them to tables</p>
        </div>
        <Button onClick={() => setShowAddTable(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Table
        </Button>
      </div>

      <Card className="mb-6 p-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-brand-gold" />
            <span className="text-brand-cream">{tables.length} Tables</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-gold" />
            <span className="text-brand-cream">
              {unassignedGuests.length} Unassigned / {unassignedGuests.length + tables.reduce((sum, t) => sum + t.assignedCount, 0)} Confirmed
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tables.map(table => (
              <Card key={table.id} className="p-0 overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-brand-gold/10">
                  <div>
                    <h3 className="text-lg font-medium text-brand-cream">{table.name}</h3>
                    <p className="text-brand-cream/60 text-sm">
                      {table.assignedCount} / {table.capacity} seats ({table.shape})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingTable(table)}
                      className="p-2 hover:bg-brand-dark-lighter rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-brand-cream/60" />
                    </button>
                    <button
                      onClick={() => handleDeleteTable(table.id)}
                      className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>

                <div
                  onDragOver={(e) => handleDragOver(e, `table-${table.id}`)}
                  onDrop={(e) => handleDrop(e, `table-${table.id}`)}
                  onDragLeave={() => setDragOverZone(null)}
                  className={`min-h-[120px] p-3 transition-colors ${
                    dragOverZone === `table-${table.id}`
                      ? 'bg-brand-gold/10 border-2 border-dashed border-brand-gold/40'
                      : 'bg-brand-dark-light'
                  }`}
                >
                  {table.guests.map(guest => (
                    <div
                      key={guest.id}
                      draggable
                      onDragStart={() => handleDragStart(guest.id)}
                      onDragEnd={handleDragEnd}
                      className="flex items-center justify-between p-2 mb-2 bg-brand-dark rounded-lg group cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold text-sm font-medium">
                          {guest.first_name[0]}{guest.last_name?.[0] || ''}
                        </div>
                        <span className="text-brand-cream text-sm">
                          {guest.first_name} {guest.last_name}
                        </span>
                        {guest.confirmed_plus_ones > 0 && (
                          <span className="text-brand-gold text-xs">+{guest.confirmed_plus_ones}</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleUnassignGuest(guest.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-all"
                      >
                        <X className="w-3 h-3 text-red-400" />
                      </button>
                    </div>
                  ))}

                  {table.assignedCount === 0 && dragOverZone !== `table-${table.id}` && (
                    <div className="text-center text-brand-cream/30 text-sm py-4">
                      Drop guests here
                    </div>
                  )}

                  {table.assignedCount >= table.capacity && (
                    <div className="text-center text-red-400 text-sm py-2">
                      Mesa llena
                    </div>
                  )}
                </div>
              </Card>
            ))}

            {tables.length === 0 && (
              <Card className="col-span-2 text-center py-12">
                <Grid3X3 className="w-12 h-12 text-brand-gold/40 mx-auto mb-4" />
                <h3 className="text-xl font-serif text-brand-cream mb-2">No tables yet</h3>
                <p className="text-brand-cream/60 mb-6">Add tables to start assigning guests</p>
                <Button onClick={() => setShowAddTable(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Table
                </Button>
              </Card>
            )}
          </div>
        </div>

        <div>
          <Card>
            <h3 className="text-lg font-serif text-brand-cream mb-4">Unassigned Guests</h3>
            <div
              onDragOver={(e) => handleDragOver(e, 'unassigned')}
              onDrop={(e) => handleDrop(e, 'unassigned')}
              onDragLeave={() => setDragOverZone(null)}
              className={`space-y-2 min-h-[100px] rounded-lg p-2 transition-colors ${
                dragOverZone === 'unassigned'
                  ? 'bg-brand-gold/10 border-2 border-dashed border-brand-gold/40'
                  : ''
              }`}
            >
              {unassignedGuests.map(guest => (
                <div
                  key={guest.id}
                  draggable
                  onDragStart={() => handleDragStart(guest.id)}
                  onDragEnd={handleDragEnd}
                  className="flex items-center gap-2 p-3 bg-brand-dark-lighter rounded-lg cursor-grab active:cursor-grabbing hover:bg-brand-dark-light transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold text-sm font-medium">
                    {guest.first_name[0]}{guest.last_name?.[0] || ''}
                  </div>
                  <div>
                    <div className="text-brand-cream text-sm">
                      {guest.first_name} {guest.last_name}
                    </div>
                    {guest.confirmed_plus_ones > 0 && (
                      <div className="text-brand-cream/60 text-xs">+{guest.confirmed_plus_ones} guest(s)</div>
                    )}
                  </div>
                </div>
              ))}

              {unassignedGuests.length === 0 && (
                <div className="text-center text-brand-cream/40 py-8 text-sm">
                  All confirmed guests have been assigned
                </div>
              )}
            </div>
          </Card>

          <Card className="mt-4">
            <div className="flex items-center gap-2 text-brand-cream/60 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>Drag guests to tables to assign them</span>
            </div>
          </Card>
        </div>
      </div>

      {(showAddTable || editingTable) && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <h2 className="text-xl font-serif text-brand-cream mb-6">
              {editingTable ? 'Edit Table' : 'Add New Table'}
            </h2>

            <form onSubmit={editingTable ? handleUpdateTable : handleAddTable} className="space-y-4">
              <Input
                label="Table Name *"
                placeholder="e.g., Table 1, Head Table"
                value={editingTable ? editingTable.name : newTable.name}
                onChange={(e) => editingTable
                  ? setEditingTable(prev => prev ? { ...prev, name: e.target.value } : null)
                  : setNewTable(prev => ({ ...prev, name: e.target.value }))}
                required
              />

              <Input
                label="Number of Seats"
                type="number"
                min="1"
                value={editingTable ? editingTable.capacity : newTable.capacity}
                onChange={(e) => editingTable
                  ? setEditingTable(prev => prev ? { ...prev, capacity: parseInt(e.target.value) } : null)
                  : setNewTable(prev => ({ ...prev, capacity: parseInt(e.target.value) }))}
              />

              <div>
                <label className="block text-sm font-medium text-brand-cream mb-2">Shape</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => editingTable
                      ? setEditingTable(prev => prev ? { ...prev, shape: 'round' } : null)
                      : setNewTable(prev => ({ ...prev, shape: 'round' }))
                    }
                    className={`p-3 rounded-lg border text-center capitalize ${
                      (editingTable ? editingTable.shape : newTable.shape) === 'round'
                        ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                        : 'border-brand-gold/20 text-brand-cream/60'
                    }`}
                  >
                    Round
                  </button>
                  <button
                    type="button"
                    onClick={() => editingTable
                      ? setEditingTable(prev => prev ? { ...prev, shape: 'rectangular' } : null)
                      : setNewTable(prev => ({ ...prev, shape: 'rectangular' }))
                    }
                    className={`p-3 rounded-lg border text-center capitalize ${
                      (editingTable ? editingTable.shape : newTable.shape) === 'rectangular'
                        ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                        : 'border-brand-gold/20 text-brand-cream/60'
                    }`}
                  >
                    Rectangular
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowAddTable(false);
                    setEditingTable(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingTable ? 'Save Changes' : 'Add Table'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}