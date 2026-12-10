import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import CreateTicket from '../components/CreateTicket';
import TicketDetails from '../components/TicketDetails';

function ProjectBoard() {
    const {projectId} = useParams();

    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);

    const statuses = ['To Do', 'In Progress', 'In Review', 'Done'];

    useEffect(() => {
        const fetchTickets = async () => {
            try{
                setLoading(true);
                setError('');

                const response = await api.get(`/tickets/project/${projectId}?page=1&limit=100`);

                setTickets(response.data.tickets);
            }catch (error){
                setError(error.response?.data?.message || 'Failed to load project tickets')
            }finally{
                setLoading(false);
            }
        };

        fetchTickets();
    }, [projectId]);

    if (loading){
        return <p>Loading tickets...</p>;
    }

    if (error){
        return <p>{error}</p>
    }

    const getPriorityStyle = (priority) => {
        switch (priority){
            case 'High':
                return 'bg-red-100 text-red-700';
            case 'Medium':
                return 'bg-yellow-100 text-yellow-700';
            case 'Low':
                return 'bg-green-100 text-green-700';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <h1 className="mb-2 text-2xl font-bold">
                Project Board
            </h1>

            <p className="mb-6 text-gray-600">
                Project ID: {projectId} | Total Tickets: {tickets.length}
            </p>

            <button onClick={() => setShowCreateForm(true)}
                className='mb-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700'
                >
                    + Create Ticket

            </button>

            {showCreateForm && (
                <CreateTicket
                projectId={projectId}
                onTicketCreated={(newTicket) => {
                    setTickets((previous) => [
                        ...previous,
                        newTicket
                    ]);
                }}
                onClose={() => setShowCreateForm(false)}
                />
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                {statuses.map((status) => {
                    const statusTickets = tickets.filter(
                        (ticket) => ticket.status === status
                    );
                    return (
                        <div key={status} className="rounded-lg bg-gray-200 p-4">
                            <div className='mb-4 flex items-center justify-between'>
                                <h2 className='font-semibold text-gray-800'>
                                    {status}
                                </h2>

                                <span className='rounded-full bg-white px-3 py-1 text-sm'>
                                    {statusTickets.length}
                                </span>
                            </div>

                            <div className='space-y-3'>
                                {statusTickets.length === 0 ? (
                                    <p className='text-sm text-gray-500'>No Tickets</p>
                                ) : (
                                    statusTickets.map((ticket) => (
                                        <div 
                                            key={ticket.id}
                                            onClick={() => setSelectedTicket(ticket)}
                                            className='cursor-pointer rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md'
                                        >
                                            <div className='mb-3 flex items-center justify-between'>
                                                <span className='text-xs font-semibold text-blue-600'>
                                                    {ticket.ticket_key}
                                                </span>
                                                <span className={`rounded-full px-2 py-1 text-xs font-medium ${getPriorityStyle(ticket.priority)}`}>
                                                    {ticket.priority}
                                                </span>
                                            </div>

                                            <h3 className="mb-3 font-medium text-gray-900">
                                                {ticket.title}
                                            </h3>

                                            <div className='mb-3'>
                                                <span className='rounded-lg bg-gray-100 px-2 py-1 text-xs text-gray-700'>
                                                    {ticket.type}
                                                </span>
                                            </div>

                                            <div className='border-t border-gray-100 pt-3'>
                                                <p className='text-xs text-gray-500'>
                                                    Assignee
                                                </p>
                                                <p className='mt-1 text-sm font-medium text-gray-700'>
                                                    {ticket.assignee_name || 'Unassigned'}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            {selectedTicket && (
                <TicketDetails
                key={selectedTicket.id}
                ticket={selectedTicket}
                onClose={() => setSelectedTicket(null)}
                onTicketUpdated={(updatedTicket) => {
                    setTickets((previous) => 
                    previous.map((ticket) =>
                    ticket.id === updatedTicket.id ? {...ticket, ...updatedTicket} : ticket));

                    setSelectedTicket((previous) => ({
                        ...previous,
                        ...updatedTicket
                    }));
                }}/>
            )}
        </div>
    );
}

export default ProjectBoard;