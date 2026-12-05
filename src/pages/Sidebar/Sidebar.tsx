import './sidebar.scss';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { UserSideBarMenuItems, AdminSideBarMenuItems, Admin01SideBarMenuItems, AgentSideBarMenuItems } from './SidebarUtils';
import { Avatar, Toolbar, Typography, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { SideBarMenuItemType } from '../../store/store';
import { ExpandMoreIcon, ExpandLessIcon } from '../Icons';
import { useGetMemberDetails } from '../../api/Memeber';
import LoadingComponent from '../../components/common/LoadingComponent';
import { toast } from 'react-toastify';
import TokenService from '../../api/token/tokenService';

const Sidebar = ({ isOpen, onClose, role }: { isOpen: boolean, onClose: () => void, role: string | null }) => {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>('Dashboard');
  const [closingItem, setClosingItem] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (closingItem) {
      const timer = setTimeout(() => {
        setClosingItem(null);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [closingItem]);

  const handleToggle = (itemName: string) => {
    if (expandedItem && expandedItem !== itemName) {
      setClosingItem(expandedItem);
    }
    setExpandedItem(prev => prev === itemName ? null : itemName);
  };

  const handleSelect = (itemName: string) => {
    setSelectedItem(itemName);
    // Close sidebar on mobile regardless of submenu state
    if (window.innerWidth < 900) {
      onClose();
    }
  };
  const menuItems =
    role === "ADMIN_01" ? Admin01SideBarMenuItems :
      role === "ADMIN" ? AdminSideBarMenuItems :
        role === "AGENT" ? AgentSideBarMenuItems :
          UserSideBarMenuItems;
  const userId = TokenService.getUserId()
  const memberMutatation = useGetMemberDetails(userId!)
  const { data: fethedUser, isLoading, isError, error } = memberMutatation
  const name = fethedUser?.Name || fethedUser?.username

  useEffect(() => {
    if (isError) {
      toast.error(error?.message || 'Failed to fetch user details')
    }
  }, [isError, error])



  const isNidhiRole = role === "ADMIN_01" || role === "AGENT" || role === "ADMIN";

  return (
    <motion.div
      className={`sidebar ${isOpen ? 'open' : 'closed'}`}
      initial={{ width: 0 }}
      animate={{ width: isOpen ? 250 : 0 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      style={{
        zIndex: 1200,
        background: isNidhiRole ? '#1F333B' : undefined,
        boxShadow: isOpen && isNidhiRole ? '4px 0 20px rgba(31, 51, 59, 0.4)' : 'none',
        overflow: 'hidden',
        pointerEvents: isOpen ? 'auto' : 'none',
        borderRight: isNidhiRole ? '1px solid rgba(254, 128, 1, 0.2)' : 'none'
      }}
    >
      <Toolbar className="navbar-toolbar" sx={{ minHeight: { xs: '58px !important', md: '64px !important' } }} />
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="sidebar-header"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            style={{
              padding: '14px 14px 14px 16px',
              flexDirection: 'column',
              alignItems: 'stretch',
              borderBottom: isNidhiRole ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
            }}
          >
            {(() => {
              const displayName = fethedUser?.Name || name || 'User';
              const displayId =
                fethedUser?.member_code ||
                fethedUser?.Member_id ||
                fethedUser?.member_id ||
                fethedUser?.username ||
                '';
              const showIdBadge = Boolean(displayId) && displayId !== displayName;
              const badgeText = showIdBadge
                ? `ID: ${displayId}`
                : role
                  ? String(role).replace(/_/g, ' ')
                  : '';

              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    width: '100%',
                    padding: isNidhiRole ? '10px 12px' : '0',
                    borderRadius: isNidhiRole ? '12px' : '0',
                    background: isNidhiRole ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                    border: isNidhiRole ? '1px solid rgba(255, 255, 255, 0.07)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0, flex: 1 }}>
                    <Avatar
                      alt="User Avatar"
                      src={fethedUser?.profile_image || ''}
                      sx={
                        isNidhiRole
                          ? {
                              width: 40,
                              height: 40,
                              flexShrink: 0,
                              fontWeight: 800,
                              fontSize: '1rem',
                              color: '#FFFFFF',
                              background: 'linear-gradient(135deg, #FE8001 0%, #FF9933 100%)',
                              boxShadow: '0 4px 12px rgba(254, 128, 1, 0.28)',
                              border: '2px solid rgba(254, 128, 1, 0.45)',
                            }
                          : {
                              width: 40,
                              height: 40,
                              flexShrink: 0,
                              fontWeight: 800,
                              bgcolor: '#FE8001',
                              color: '#FFFFFF',
                            }
                      }
                    >
                      {!fethedUser?.profileImage && displayName.charAt(0).toUpperCase()}
                    </Avatar>

                    <div className="welcome-text" style={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: '#FE8001',
                          fontSize: '0.65rem',
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          lineHeight: 1.2,
                        }}
                      >
                        Welcome back
                      </Typography>
                      <Typography
                        noWrap
                        title={displayName}
                        sx={{
                          color: isNidhiRole ? '#FFFFFF' : '#1F333B',
                          fontSize: '0.92rem',
                          fontWeight: 700,
                          lineHeight: 1.3,
                          mt: '1px',
                        }}
                      >
                        {displayName}
                      </Typography>
                      {badgeText && (
                        <Typography
                          noWrap
                          sx={{
                            display: 'inline-block',
                            mt: '4px',
                            px: '7px',
                            py: '1px',
                            borderRadius: '6px',
                            fontSize: '0.66rem',
                            fontWeight: 600,
                            fontFamily: showIdBadge ? 'monospace' : 'inherit',
                            letterSpacing: showIdBadge ? '0.02em' : '0.06em',
                            color: isNidhiRole ? 'rgba(255, 255, 255, 0.78)' : '#475569',
                            bgcolor: isNidhiRole ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
                            maxWidth: '100%',
                          }}
                        >
                          {badgeText}
                        </Typography>
                      )}
                    </div>
                  </div>

              {/* Mobile Close Button */}
              <IconButton
                onClick={onClose}
                size="small"
                sx={{
                  display: { xs: 'flex', md: 'none' },
                  color: isNidhiRole ? '#FE8001' : '#64748B',
                  bgcolor: isNidhiRole ? 'rgba(254, 128, 1, 0.12)' : 'rgba(0, 0, 0, 0.05)',
                  borderRadius: '10px',
                  p: 0.6,
                  '&:hover': {
                    bgcolor: 'rgba(254, 128, 1, 0.25)',
                    color: '#FE8001'
                  }
                }}
                aria-label="Close menu"
              >
                <CloseIcon fontSize="small" />
              </IconButton>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
      <div style={{
        height: 'calc(100dvh - 140px)',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        paddingTop: isNidhiRole ? '10px' : undefined,
        paddingLeft: isNidhiRole ? '10px' : undefined,
        paddingRight: isNidhiRole ? '10px' : undefined,
        paddingBottom: 'calc(40px + env(safe-area-inset-bottom, 0px))'
      }}>

        <AnimatePresence>
          {menuItems.filter((item: SideBarMenuItemType) => {
            if (role === "USER" && item.name === "Add-On Packages" && fethedUser?.upgrade_status !== 'Active') {
              return false;
            }
            return true;
          }).map((item: SideBarMenuItemType) => {
            const isSelected = selectedItem === item.name;
            const backgroundColor = isSelected && isNidhiRole
              ? 'rgba(254, 128, 1, 0.15)'
              : 'transparent';

            return (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <div
                  onClick={() => {
                    if (item.isExpandable) {
                      handleToggle(item.name);
                    } else {
                      navigate(item.path!);
                      handleSelect(item.name);
                    }
                  }}
                  className={`menu-item ${isSelected ? 'selected' : ''}`}
                  style={isNidhiRole ? {
                    background: backgroundColor,
                    borderRadius: '12px',
                    marginBottom: '4px',
                    border: isSelected
                      ? '1px solid rgba(254, 128, 1, 0.4)'
                      : '1px solid transparent',
                    transition: 'all 0.3s ease',
                    backdropFilter: isSelected ? 'blur(10px)' : 'none',
                    padding: '10px 16px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: '48px',
                  } : {}}
                >
                  <span style={isNidhiRole ? {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    color: isSelected ? '#FE8001' : 'rgba(255, 255, 255, 0.9)',
                    fontWeight: isSelected ? '700' : '500',
                    flex: 1,
                  } : {}}>

                    {item.icon}
                    <span style={isNidhiRole ? { flex: 1 } : {}}>{item.name}</span>
                  </span>

                  {item.isExpandable && (
                    <span
                      style={isNidhiRole ? {
                        marginLeft: 'auto',
                        color: 'rgba(255, 255, 255, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      } : { marginLeft: 'auto' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggle(item.name);
                      }}
                    >
                      {expandedItem === item.name ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                    </span>
                  )}
                </div>
                {item.isExpandable && (
                  <motion.div
                    className="sub-items"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{
                      height: (expandedItem === item.name || closingItem === item.name) ? 'auto' : 0,
                      opacity: expandedItem === item.name ? 1 : 0
                    }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    style={isNidhiRole ? {
                      background: 'rgba(254, 128, 1, 0.05)',
                      borderRadius: '8px',
                      margin: '4px 0 4px 8px',
                      overflow: 'hidden',
                      border: '1px solid rgba(254, 128, 1, 0.15)',
                    } : {}}
                  >
                    <AnimatePresence>
                      {(expandedItem === item.name || closingItem === item.name) && item.subItems?.map(subItem => {
                        const isSubItemActive = location.pathname === subItem.path;
                        const subItemBackground = isSubItemActive && isNidhiRole
                          ? 'linear-gradient(135deg, rgba(254, 128, 1, 0.25) 0%, rgba(31, 51, 59, 0.6) 100%)'
                          : 'transparent';

                        return (
                          <motion.div
                            key={subItem.name}
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Link
                              to={subItem.path ?? '#'}
                              className={`sub-item ${isSubItemActive ? 'selected' : ''}`}
                              onClick={() => {
                                handleSelect(item.name);
                                if (window.innerWidth < 900) {
                                  onClose();
                                }
                              }}
                              style={isNidhiRole ? {
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '10px 12px',
                                color: isSubItemActive ? '#FE8001' : 'rgba(255, 255, 255, 0.8)',
                                background: subItemBackground,
                                borderRadius: '6px',
                                margin: '2px 8px',
                                textDecoration: 'none',
                                transition: 'all 0.3s ease',
                                cursor: 'pointer',
                              } : {}}
                            >
                              <span
                                className="sub-item-icon"
                                style={isNidhiRole ? {
                                  color: isSubItemActive ? '#FE8001' : 'rgba(255, 255, 255, 0.7)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: '20px',
                                } : {}}
                              >
                                {subItem.icon}
                              </span>
                              <span
                                className="sub-item-name"
                                style={isNidhiRole ? {
                                  fontWeight: isSubItemActive ? '600' : '500',
                                  fontSize: '0.875rem',
                                  color: isSubItemActive ? '#FE8001' : 'inherit',
                                  flex: 1,
                                } : {}}
                              >
                                {subItem.name}
                              </span>
                            </Link>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {isLoading && <LoadingComponent />}
      </div>
    </motion.div>
  );
}

export default Sidebar;
